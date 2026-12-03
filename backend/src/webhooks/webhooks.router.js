const { Router } = require('express');
const axios = require('axios');
const Installation = require('../schemas/installation.schema');
const { MessageLog, MessageDirection, MessageStatus } = require('../schemas/message-log.schema');
const ArchivedToken = require('../schemas/archived-token.schema');
const CompanyLocation = require('../schemas/company-location.schema');
const Referral = require('../schemas/referral.schema');
const PhoneAuthSession = require('../schemas/phone-auth-session.schema');
const ContactMapping = require('../schemas/contact-mapping.schema');
const AppConfig = require('../schemas/app-config.schema');
const { formatError } = require('../utils/format-error');
const { ghlSignatureGuard, GHL_WEBHOOK_VERIFY_MODE } = require('./ghl-signature');
const path = require('path');
const { persistAttachment, mediaCategory, extFromMime } = require('../media/media-store');
const { describeSpecialContent } = require('./special-content');
const { extractContactInfo } = require('../utils/contact-extract');
const { TRIGGERS } = require('../workflows/trigger-keys');

// Bot API refuses getFile for anything larger than 20 MB.
const BOT_DOWNLOAD_MAX_BYTES = 20 * 1024 * 1024;

/**
 * Pick the media out of a Bot API message. Returns null for text-only messages.
 * Order matters: Telegram also fills `document` on GIFs (`animation`), so
 * animation must be checked before document.
 */
function extractBotMedia(message) {
  if (message.photo && message.photo.length > 0) {
    const largest = message.photo[message.photo.length - 1];
    return {
      fileId: largest.file_id,
      fileSize: largest.file_size,
      mimeType: 'image/jpeg',
      category: 'photo',
      label: '🖼️ Photo',
    };
  }

  const pick = (obj, label, defaultMime) => ({
    fileId: obj.file_id,
    fileSize: obj.file_size,
    filename: obj.file_name,
    mimeType: obj.mime_type || defaultMime,
    label,
  });

  let media = null;
  if (message.animation) media = pick(message.animation, '🎞️ GIF', 'video/mp4');
  else if (message.video) media = pick(message.video, '🎬 Video', 'video/mp4');
  else if (message.video_note) media = pick(message.video_note, '🎬 Video message', 'video/mp4');
  else if (message.voice) media = pick(message.voice, '🎤 Voice message', 'audio/ogg');
  else if (message.audio) media = pick(message.audio, '🎵 Audio', 'audio/mpeg');
  else if (message.document) {
    media = pick(message.document, `📎 File${message.document.file_name ? `: ${message.document.file_name}` : ''}`, 'application/octet-stream');
  } else if (message.sticker) {
    return { sticker: true, emoji: message.sticker.emoji };
  }

  if (media) media.category = mediaCategory(media.mimeType);
  return media;
}

function createWebhooksRouter(
  settingsService,
  telegramService,
  ghlService,
  contactMappingService,
  connectionManager,
  workflowsService,
  billingService,
) {
  const router = Router();

  console.log(`[Webhook] GHL signature verification: ${GHL_WEBHOOK_VERIFY_MODE.toUpperCase()}`);

  // ═══════════════════════════════════════════════════════════
  // INBOUND: Telegram → GHL (Bot API webhooks only)
  // ═══════════════════════════════════════════════════════════

  router.post('/telegram/:locationId', async (req, res) => {
    const { locationId } = req.params;
    const secretToken = req.headers['x-telegram-bot-api-secret-token'];
    const update = req.body;

    // Step 1: Verify the webhook secret
    const expectedSecret = await settingsService.getWebhookSecret(locationId);
    if (!expectedSecret || secretToken !== expectedSecret) {
      // Log it — a silent 401 here looks like "Telegram isn't hitting the server" when
      // in fact it is, but the stored secret and the webhook's secret have drifted.
      console.warn(
        `[Webhook] Rejected Telegram update for ${locationId}: secret ${expectedSecret ? 'mismatch' : 'not configured'} — reconnect the bot to re-sync.`,
      );
      return res.status(401).json({ error: 'Invalid Telegram webhook secret' });
    }

    // Step 2: Route non-message updates (inline-button taps, membership/block changes)
    // before the message path. These are best-effort and always ack 200 to Telegram.
    if (update.callback_query) {
      handleCallbackQuery(locationId, update.callback_query).catch((err) =>
        console.error(`[Webhook] callback_query handler failed for ${locationId}: ${err.message}`),
      );
      return res.json({ ok: true });
    }
    if (update.my_chat_member || update.chat_member) {
      handleChatMemberUpdate(locationId, update.my_chat_member || update.chat_member, !!update.my_chat_member)
        .catch((err) => console.error(`[Webhook] chat_member handler failed for ${locationId}: ${err.message}`));
      return res.json({ ok: true });
    }

    // Step 2b: Extract the message (handle both new and edited messages)
    const message = update.message || update.edited_message;
    if (!message) {
      console.debug('Received Telegram update without a message, skipping');
      return res.json({ ok: true });
    }

    const chatId = message.chat.id;
    const telegramUser = message.from;
    const isEdited = !!update.edited_message;

    console.log(`Inbound Telegram message from chat ${chatId} for location ${locationId}`);

    try {
      // Dedup: skip only if THIS exact message was already processed. Telegram
      // message_id is unique per-chat, NOT globally — so we must key on chatId too,
      // otherwise message #5 in one chat collides with message #5 in another and
      // real messages get wrongly dropped.
      const alreadyProcessed = await MessageLog.findOne({
        locationId,
        telegramChatId: chatId,
        telegramMessageId: message.message_id,
        direction: MessageDirection.INBOUND,
      });
      if (alreadyProcessed) {
        console.log(`Duplicate bot inbound message ${message.message_id} in chat ${chatId} for location ${locationId}, skipping`);
        return res.json({ ok: true });
      }

      // Step 3: Get the installation's conversation provider ID
      const installation = await Installation.findOne({ locationId });

      if (!installation) {
        console.error(`No installation found for location: ${locationId}`);
        return res.json({ ok: false });
      }

      // Step 3.5: Charge FIRST. If the charge fails (e.g. insufficient funds), do NOT
      // sync — no contact, no message. The transaction is marked failed with a reason
      // and the wallet flag is set (banner) inside chargeForAction.
      if (billingService) {
        const charge = await billingService.chargeForAction({
          locationId,
          companyId: installation.companyId,
          actionType: 'telegram_inbound',
        });
        if (!billingService.shouldProceedAfterCharge(charge)) {
          console.warn(
            `[Billing] Inbound not synced for ${locationId} — charge failed: ${charge.error}`,
          );
          return res.json({ ok: true, skipped: 'charge_failed' });
        }
      }

      // Step 4: Get or create the GHL contact
      const { ghlContactId, isNew: isNewContact } =
        await contactMappingService.getOrCreateContact(locationId, telegramUser, chatId);

      // Step 5: Build the message content
      let messageText = message.text || message.caption || '';
      if (isEdited && messageText) {
        messageText = `[Edited] ${messageText}`;
      }

      // Special content (location, venue, contact, poll, dice) has no text/caption and
      // isn't a downloadable file — without this it syncs as a blank thread entry.
      if (!messageText) {
        const special = describeSpecialContent(message);
        if (special) messageText = special;
      }

      // Lead capture: if the contact shared THEIR OWN phone number (Telegram sets
      // contact.user_id === the sender's id for "share my contact"):
      //  1. If an existing GHL contact already has that number, re-point this Telegram
      //     chat to it so the conversation merges into the existing record (no duplicate).
      //  2. Otherwise save the number onto the auto-created contact so the business can
      //     call/SMS from GHL. Best-effort — never blocks the message.
      let sharedPhoneContactId = ghlContactId;
      if (message.contact?.phone_number && String(message.contact.user_id) === String(telegramUser?.id)) {
        const phone = message.contact.phone_number.startsWith('+')
          ? message.contact.phone_number
          : `+${message.contact.phone_number}`;
        try {
          sharedPhoneContactId = await contactMappingService.linkSharedPhoneToExistingContact(
            locationId, chatId, ghlContactId, phone,
          );
          if (sharedPhoneContactId === ghlContactId) {
            // No existing match — save the number onto this contact.
            await ghlService.updateContact(locationId, ghlContactId, { phone });
            console.log(`[Lead] Saved shared phone ${phone} to contact ${ghlContactId} (${locationId})`);
          }
        } catch (err) {
          console.warn(`[Lead] Could not process shared phone for ${ghlContactId} (continuing): ${err.message}`);
        }
      }

      // Lead capture from typed text: if the message body contains a phone number or
      // email, fill them onto the contact — but only fields that are empty (never
      // overwrite). Cheap pre-check (has @ or a digit run) before any GHL read.
      const rawText = message.text || message.caption || '';
      if (rawText && (/@/.test(rawText) || /\d{6,}/.test(rawText.replace(/[^\d]/g, '')))) {
        const info = extractContactInfo(rawText, { defaultCountryCode: process.env.DEFAULT_PHONE_COUNTRY_CODE });
        if (info.phone || info.email) {
          sharedPhoneContactId = await contactMappingService.matchAndLinkByContactInfo(
            locationId, chatId, sharedPhoneContactId, info,
          );
        }
      }

      // Step 6: Handle attachments (photo, video, voice, audio, file, GIF, sticker).
      // Files are downloaded server-side and uploaded to GHL so the link is permanent
      // and never exposes the bot token.
      const attachments = [];
      const media = extractBotMedia(message);

      if (media?.sticker) {
        // Stickers are .webp/.tgs, which GHL can't show — send the emoji instead.
        if (!messageText) messageText = `${media.emoji || ''} (sticker)`.trim();
      } else if (media) {
        const botToken = await settingsService.getBotToken(locationId);
        let attachmentUrl = null;

        if (botToken && !(media.fileSize > BOT_DOWNLOAD_MAX_BYTES)) {
          try {
            const { buffer, filePath } = await telegramService.downloadFile(botToken, media.fileId);
            attachmentUrl = await persistAttachment(ghlService, {
              locationId,
              contactId: ghlContactId,
              buffer,
              // Name from the mime type when Telegram gives no file name — its own
              // paths use .oga for voice, which GHL's upload rejects (it wants .ogg).
              filename:
                media.filename ||
                (extFromMime(media.mimeType)
                  ? `telegram-${media.category}${extFromMime(media.mimeType)}`
                  : path.basename(filePath)),
              mimeType: media.mimeType,
            });
          } catch (err) {
            console.warn(`Failed to fetch ${media.label} for location ${locationId}: ${formatError(err)}`);
          }
        }

        if (attachmentUrl) {
          attachments.push(attachmentUrl);
        } else {
          // Never sync an empty bubble — tell the agent what the customer sent.
          const reason = media.fileSize > BOT_DOWNLOAD_MAX_BYTES ? 'too large to load' : 'could not be loaded';
          const note = `[${media.label} — ${reason}]`;
          messageText = messageText ? `${messageText}\n${note}` : note;
        }
      }

      // Step 7: Push to GHL Conversations. If the GHL contact was deleted, recreate
      // it once and retry instead of failing every message forever. Use the phone-linked
      // contact when a shared number merged this chat into an existing record.
      let activeContactId = sharedPhoneContactId;
      let result;
      try {
        result = await ghlService.addInboundMessage(locationId, {
          conversationProviderId: installation.conversationProviderId,
          contactId: activeContactId,
          message: messageText || undefined,
          attachments: attachments.length > 0 ? attachments : undefined,
          altId: String(chatId),
        });
      } catch (err) {
        if (!err.contactDeleted) throw err;
        const recreated = await contactMappingService.recreateContact(
          locationId, telegramUser, chatId, 'bot',
        );
        activeContactId = recreated.ghlContactId;
        result = await ghlService.addInboundMessage(locationId, {
          conversationProviderId: installation.conversationProviderId,
          contactId: activeContactId,
          message: messageText || undefined,
          attachments: attachments.length > 0 ? attachments : undefined,
          altId: String(chatId),
        });
      }

      // Step 8: Log the message
      await MessageLog.create({
        locationId,
        direction: MessageDirection.INBOUND,
        telegramChatId: chatId,
        ghlMessageId: result.messageId,
        telegramMessageId: message.message_id,
        status: MessageStatus.DELIVERED,
      });

      console.log(
        `Inbound message synced: Telegram chat ${chatId} → GHL message ${result.messageId}`,
      );

      // (Charged already in Step 3.5 — charge-first model.)

      // Step 9: Fire workflow triggers (fire-and-forget)
      if (workflowsService) {
        const messageType = message.text
          ? 'text'
          : media && !media.sticker
            ? media.category
            : 'other';
        const triggerPayload = {
          // Use activeContactId, NOT the original ghlContactId — if the contact was
          // deleted in GHL and recreated above, activeContactId is the live one. Using
          // the old (deleted) id would make the workflow run on a dead contact and its
          // actions fail on the first message after a delete.
          contactId: activeContactId,
          telegramChatId: chatId,
          // The sender's actual Telegram user ID. For a 1:1 DM this equals chatId, but
          // for a GROUP message chatId is the group's id — so this is the correct value
          // to use when removing/acting on the person (e.g. Remove from Group action).
          telegramUserId: telegramUser?.id,
          telegramUsername: telegramUser.username || '',
          telegramFirstName: telegramUser.first_name,
          messageText: messageText,
          messageType,
          telegramMessageId: message.message_id,
          timestamp: new Date().toISOString(),
        };

        // Always: message received
        workflowsService.fireTrigger(TRIGGERS.MESSAGE_RECEIVED, locationId, triggerPayload)
          .catch((err) => console.error(`[Workflows] message trigger: ${err.message}`));

        // Edited message — we already ingest edited_message and prefix [Edited]; fire a
        // distinct trigger so workflows can react to edits specifically.
        if (isEdited) {
          workflowsService.fireTrigger(TRIGGERS.MESSAGE_EDITED, locationId, triggerPayload)
            .catch((err) => console.error(`[Workflows] edited trigger: ${err.message}`));
        }

        // New contact
        if (isNewContact) {
          workflowsService.fireTrigger(TRIGGERS.NEW_CONTACT, locationId, triggerPayload)
            .catch((err) => console.error(`[Workflows] new contact trigger: ${err.message}`));
        }

        // Bot command (message starts with /)
        if (messageText && messageText.startsWith('/')) {
          const command = messageText.split(' ')[0].split('@')[0]; // /start@botname → /start
          workflowsService.fireTrigger(TRIGGERS.BOT_COMMAND, locationId, { ...triggerPayload, command })
            .catch((err) => console.error(`[Workflows] bot command trigger: ${err.message}`));
        }

        // Media received (photo, video, audio, document) — same categories as phone mode
        if (['photo', 'video', 'audio', 'document'].includes(messageType)) {
          const mediaPayload = {
            ...triggerPayload,
            mediaType: messageType,
            mediaUrl: attachments.length > 0 ? attachments[0] : '',
          };
          workflowsService.fireTrigger(TRIGGERS.MEDIA_RECEIVED, locationId, mediaPayload)
            .catch((err) => console.error(`[Workflows] media trigger: ${err.message}`));
        }

        // Contact reactivated (no message from this chat in last 7 days)
        try {
          const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          const recentMessage = await MessageLog.findOne({
            locationId,
            telegramChatId: chatId,
            direction: MessageDirection.INBOUND,
            createdAt: { $gte: sevenDaysAgo },
            _id: { $ne: result.messageId }, // exclude current message
          }).lean();

          if (!recentMessage && !isNewContact) {
            workflowsService.fireTrigger(TRIGGERS.CONTACT_REACTIVATED, locationId, triggerPayload)
              .catch((err) => console.error(`[Workflows] reactivated trigger: ${err.message}`));
          }
        } catch (err) {
          // Don't block on reactivation check failure
        }
      }

      res.json({ ok: true });
    } catch (error) {
      console.error(`Failed to process inbound Telegram message from chat ${chatId}`);
      console.error(
        `Error: ${error.message}` +
          (error?.response?.status ? ` | Status: ${error.response.status}` : '') +
          (error?.response?.data ? ` | Response: ${JSON.stringify(error.response.data)}` : ''),
      );
      if (error?.stack) {
        console.error(`Stack: ${error.stack}`);
      }

      await MessageLog.create({
        locationId,
        direction: MessageDirection.INBOUND,
        telegramChatId: chatId,
        telegramMessageId: message.message_id,
        status: MessageStatus.FAILED,
        errorMessage: error.message || 'Unknown error',
      });

      res.json({ ok: false });
    }
  });

  /**
   * Charge an inbound-style event (button tap, member join/leave, block) the same way
   * inbound messages are billed. A GHL-side meter config error must NOT swallow the
   * event, so we proceed unless it's a genuine funds failure.
   */
  async function chargeInboundEvent(locationId, installation) {
    if (!billingService || !installation) return true;
    try {
      const charge = await billingService.chargeForAction({
        locationId,
        companyId: installation.companyId,
        actionType: 'telegram_inbound',
      });
      return billingService.shouldProceedAfterCharge(charge);
    } catch (err) {
      console.warn(`[Billing] inbound-event charge threw for ${locationId} (proceeding): ${err.message}`);
      return true;
    }
  }

  /**
   * Inline-button tap (callback_query). Fires telegram_button_clicked with the button's
   * callback data, then acknowledges the tap so Telegram stops the loading spinner.
   */
  async function handleCallbackQuery(locationId, cq) {
    const from = cq.from || {};
    const chatId = cq.message?.chat?.id ?? from.id;

    // Always answer the callback so the client spinner clears (best-effort).
    try {
      const botToken = await settingsService.getBotToken(locationId);
      if (botToken) await telegramService.answerCallbackQuery(botToken, cq.id);
    } catch (err) {
      console.warn(`[Webhook] answerCallbackQuery failed for ${locationId}: ${err.message}`);
    }

    const installation = await Installation.findOne({ locationId });
    if (!installation) return;
    if (!(await chargeInboundEvent(locationId, installation))) {
      console.warn(`[Billing] button-click not fired for ${locationId} — charge failed`);
      return;
    }

    const { ghlContactId } = await contactMappingService.getOrCreateContact(
      locationId,
      { id: from.id, first_name: from.first_name, last_name: from.last_name, username: from.username },
      chatId,
    );

    if (workflowsService) {
      workflowsService.fireTrigger(TRIGGERS.BUTTON_CLICKED, locationId, {
        contactId: ghlContactId,
        telegramChatId: chatId,
        telegramUserId: from.id,
        telegramUsername: from.username || '',
        telegramFirstName: from.first_name || '',
        callbackData: cq.data || '',
        callbackQueryId: cq.id,
        messageText: cq.message?.text || '',
        telegramMessageId: cq.message?.message_id,
        timestamp: new Date().toISOString(),
      }).catch((err) => console.error(`[Workflows] button-click trigger: ${err.message}`));
    }
    console.log(`[Webhook] button clicked (${cq.data}) by ${from.id} in ${locationId}`);
  }

  /**
   * Membership / block-status change. `isMyStatus` true → the bot's own status changed
   * (my_chat_member): detect blocked/unblocked in a DM, or added/removed from a group.
   * false → another member joined/left a group the bot administers (chat_member).
   */
  async function handleChatMemberUpdate(locationId, upd, isMyStatus) {
    if (!upd) return;
    const chat = upd.chat || {};
    const newStatus = upd.new_chat_member?.status;
    const oldStatus = upd.old_chat_member?.status;
    const subject = upd.new_chat_member?.user || upd.from || {};

    const installation = await Installation.findOne({ locationId });
    if (!installation) return;

    let triggerKey = null;
    if (isMyStatus && chat.type === 'private') {
      // In a 1:1, "kicked" = the user blocked the bot; "member" = unblocked/started.
      if (newStatus === 'kicked' || newStatus === 'left') triggerKey = TRIGGERS.BOT_BLOCKED;
      else if ((oldStatus === 'kicked' || oldStatus === 'left') && newStatus === 'member') triggerKey = TRIGGERS.BOT_UNBLOCKED;
    } else {
      // Group membership change for a member (or the bot) joining/leaving.
      const joined = ['member', 'administrator', 'creator'].includes(newStatus) &&
        ['left', 'kicked'].includes(oldStatus || 'left');
      const left = ['left', 'kicked'].includes(newStatus) &&
        ['member', 'administrator', 'creator'].includes(oldStatus);
      if (joined) triggerKey = TRIGGERS.MEMBER_JOINED;
      else if (left) triggerKey = TRIGGERS.MEMBER_LEFT;
    }
    if (!triggerKey || !workflowsService) return;

    if (!(await chargeInboundEvent(locationId, installation))) {
      console.warn(`[Billing] ${triggerKey} not fired for ${locationId} — charge failed`);
      return;
    }

    workflowsService.fireTrigger(triggerKey, locationId, {
      telegramChatId: chat.id,
      chatType: chat.type,
      chatTitle: chat.title || '',
      telegramUserId: subject.id,
      telegramUsername: subject.username || '',
      telegramFirstName: subject.first_name || '',
      oldStatus: oldStatus || '',
      newStatus: newStatus || '',
      timestamp: new Date().toISOString(),
    }).catch((err) => console.error(`[Workflows] ${triggerKey} trigger: ${err.message}`));
    console.log(`[Webhook] ${triggerKey} for ${locationId}: user ${subject.id} in chat ${chat.id}`);
  }

  // ═══════════════════════════════════════════════════════════
  // OUTBOUND: GHL → Telegram
  // ═══════════════════════════════════════════════════════════

  /**
   * Send a GHL-hosted attachment to Telegram via the BOT. We download the bytes ourselves
   * and upload them (multipart) rather than passing Telegram the GHL URL — GHL's asset
   * URLs are often on internal/private hosts Telegram can't fetch ("failed to get HTTP URL
   * content"). Picks the right method by type so audio plays as a voice/audio bubble.
   * Falls back to URL-passing if the download fails.
   */
  async function sendBotAttachment(botToken, chatId, url) {
    const lower = (url || '').toLowerCase();
    const isImage = /\.(jpg|jpeg|png|gif|webp)(\?|$)/.test(lower);
    const isVoice = /\.(ogg|oga|opus)(\?|$)/.test(lower);
    const isAudio = /\.(mp3|m4a|wav|aac|flac)(\?|$)/.test(lower);

    try {
      const resp = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 });
      const buffer = Buffer.from(resp.data);
      const mimeType = resp.headers['content-type'] || undefined;
      const filename = path.basename((url.split('?')[0])) || 'file';

      let method = 'sendDocument', field = 'document';
      if (isImage) { method = 'sendPhoto'; field = 'photo'; }
      else if (isVoice) { method = 'sendVoice'; field = 'voice'; }
      else if (isAudio) { method = 'sendAudio'; field = 'audio'; }

      return await telegramService.sendFileBuffer(botToken, chatId, {
        method, field, buffer, filename, mimeType,
      });
    } catch (err) {
      // Fallback: let Telegram try to fetch the URL directly (works for public URLs).
      console.warn(`[Outbound] buffer upload failed (${err.message}), falling back to URL send for ${url}`);
      if (isImage) return telegramService.sendPhoto(botToken, chatId, url);
      return telegramService.sendDocument(botToken, chatId, url);
    }
  }

  router.post('/ghl-outbound', ghlSignatureGuard, async (req, res) => {
    const { locationId, contactId, messageId, message, attachments, replyToAltId } = req.body;

    console.log(`Outbound GHL message ${messageId} for location ${locationId}`);

    // Declared out here (not inside try) so the catch block can reference it when a
    // send fails — otherwise the catch itself throws ReferenceError and the real error
    // is lost.
    let telegramChatId = null;

    try {
      // Step 1: Resolve the Telegram chat ID
      if (replyToAltId) {
        telegramChatId = Number(replyToAltId);
      } else {
        telegramChatId = await contactMappingService.getTelegramChatId(locationId, contactId);
      }

      // No mapping in our DB — the contact may have been added manually in GHL with the
      // Telegram Chat ID / Connection filled in by hand. Build the mapping from those
      // custom fields so the send (and future ones) route correctly.
      if (!telegramChatId) {
        const hydrated = await contactMappingService.hydrateMappingFromGhlContact(locationId, contactId);
        if (hydrated?.telegramChatId) telegramChatId = hydrated.telegramChatId;
      }

      if (!telegramChatId) {
        console.error(
          `No Telegram chat ID found for contact ${contactId} in location ${locationId}`,
        );
        await ghlService.updateMessageStatus(
          locationId,
          messageId,
          'failed',
          'No Telegram chat mapped',
        );
        return res.json({ ok: false });
      }

      // Step 2: Determine transport (bot or phone) based on contact source
      const installation = await Installation.findOne({ locationId });

      // Charge FIRST. If it fails, don't send — mark the GHL message failed with reason.
      if (billingService && installation) {
        const charge = await billingService.chargeForAction({
          locationId,
          companyId: installation.companyId,
          actionType: 'telegram_outbound',
        });
        if (!billingService.shouldProceedAfterCharge(charge)) {
          console.warn(
            `[Billing] Outbound not sent for ${locationId} — charge failed: ${charge.error}`,
          );
          await ghlService.updateMessageStatus(locationId, messageId, 'failed', {
            code: 'insufficient_funds',
            type: 'saas',
            message: 'Wallet has insufficient funds — recharge to resume messaging.',
          });
          return res.json({ ok: true, skipped: 'charge_failed' });
        }
      }

      const mapping = await ContactMapping.findOne({ locationId, ghlContactId: contactId });
      const hasPhone = !!(installation?.phoneConfig?.isActive && connectionManager?.isConnected?.(locationId));
      const hasBot = !!(installation?.telegramConfig?.isActive);
      const isPhone = mapping?.source === 'phone' ? hasPhone : !hasBot && hasPhone;

      let telegramMessageId;

      if (isPhone) {
        // Phone connection — use ConnectionManager (GramJS)
        if (message) {
          telegramMessageId = await connectionManager.sendMessage(
            locationId,
            telegramChatId,
            message,
          );
        }

        if (attachments && attachments.length > 0) {
          for (const attachmentUrl of attachments) {
            const isImage = /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(attachmentUrl);
            if (isImage) {
              telegramMessageId = await connectionManager.sendPhoto(
                locationId,
                telegramChatId,
                attachmentUrl,
              );
            } else {
              telegramMessageId = await connectionManager.sendDocument(
                locationId,
                telegramChatId,
                attachmentUrl,
              );
            }
          }
        }

        // Update activity timestamp (best-effort — must not fail a delivered message)
        try {
          await Installation.updateOne(
            { locationId, phoneConfig: { $ne: null } },
            { $set: { 'phoneConfig.lastActivityAt': new Date() } },
          );
        } catch (tsErr) {
          console.error(`[Outbound] activity timestamp update failed for ${locationId}: ${tsErr.message}`);
        }
      } else {
        // Bot connection — existing flow (fetch bot token here, not earlier)
        const botToken = await settingsService.getBotToken(locationId);
        if (!botToken) {
          console.error(`No active bot for location: ${locationId}`);
          await ghlService.updateMessageStatus(
            locationId,
            messageId,
            'failed',
            'No Telegram bot configured',
          );
          return res.json({ ok: false });
        }

        if (message) {
          telegramMessageId = await telegramService.sendMessage(
            botToken,
            telegramChatId,
            message,
          );
        }

        if (attachments && attachments.length > 0) {
          for (const attachmentUrl of attachments) {
            telegramMessageId = await sendBotAttachment(botToken, telegramChatId, attachmentUrl);
          }
        }
      }

      // ── The Telegram send above succeeded. From here on, any failure is
      // POST-DELIVERY bookkeeping (status update, logging, billing) and must NOT
      // flip the message to 'failed' — the customer already received it. Each step
      // is best-effort so one failing step can't undo the others or skip billing.

      // Step 4: Mark delivered in GHL (updateMessageStatus swallows its own errors)
      await ghlService.updateMessageStatus(locationId, messageId, 'delivered');

      // Step 5: Log the message (best-effort)
      try {
        await MessageLog.create({
          locationId,
          direction: MessageDirection.OUTBOUND,
          telegramChatId,
          ghlMessageId: messageId,
          telegramMessageId: telegramMessageId || undefined,
          status: MessageStatus.DELIVERED,
        });
      } catch (logErr) {
        console.error(`[Outbound] MessageLog failed for ${messageId} (delivered anyway): ${logErr.message}`);
      }

      console.log(
        `Outbound message synced: GHL message ${messageId} → Telegram chat ${telegramChatId}`,
      );

      // (Charged already before send — charge-first model.)

      return res.json({ ok: true });
    } catch (error) {
      // Reached only if the Telegram SEND itself (or pre-send setup) failed —
      // the customer did NOT receive the message.
      console.error(`Failed to forward outbound message ${messageId} to Telegram`);
      console.error(
        `Error: ${error.message}` +
          (error?.response?.status ? ` | Status: ${error.response.status}` : '') +
          (error?.response?.data ? ` | Response: ${JSON.stringify(error.response.data)}` : ''),
      );

      // Give the CRM an actionable reason. A dead/missing phone session (revoked on
      // Telegram's side) is the common cause — surface it clearly so the user knows
      // to reconnect their Telegram, rather than seeing a generic "failed".
      const emsg = error.message || '';
      const isPhoneDown =
        /No active phone connection|AUTH_KEY_UNREGISTERED|SESSION_REVOKED|USER_DEACTIVATED|AUTH_KEY_DUPLICATED/i.test(emsg);
      const failReason = isPhoneDown
        ? 'Telegram phone session expired — reconnect your phone in the app to send messages.'
        : (emsg || 'Telegram send failed');

      // The session died mid-send (revoked on Telegram's side). Mark the phone inactive
      // so the app shows the "reconnect your Telegram" banner and we stop trying — this
      // send path doesn't go through connect(), so it wouldn't be flagged otherwise.
      if (isPhoneDown) {
        try {
          await Installation.updateOne({ locationId }, { 'phoneConfig.isActive': false });
          console.warn(`[Phone] Session revoked mid-send for ${locationId} — marked inactive, needs reconnect`);
        } catch (flagErr) {
          console.error(`[Phone] Failed to flag session inactive for ${locationId}: ${flagErr.message}`);
        }
      }

      await ghlService.updateMessageStatus(locationId, messageId, 'failed', failReason);

      await MessageLog.create({
        locationId,
        direction: MessageDirection.OUTBOUND,
        telegramChatId: telegramChatId || (replyToAltId ? Number(replyToAltId) : 0),
        ghlMessageId: messageId,
        status: MessageStatus.FAILED,
        errorMessage: error.message || 'Unknown error',
      });

      // Fire message_failed trigger. Include the chat/user ID so this trigger is
      // consistent with the others and usable for follow-up actions. For a 1:1 DM the
      // chatId is the contact's Telegram user ID (telegramChatId may be null if the
      // contact was never mapped — that's itself a common failure cause).
      if (workflowsService) {
        const failedChatId = telegramChatId != null ? telegramChatId : undefined;
        workflowsService.fireTrigger(TRIGGERS.MESSAGE_FAILED, locationId, {
          contactId,
          locationId,
          messageId,
          telegramChatId: failedChatId,
          telegramUserId: failedChatId, // for a DM, chatId === userId
          errorMessage: error.message || 'Unknown error',
          messageText: message || '',
          timestamp: new Date().toISOString(),
        }).catch(() => {});
      }

      res.json({ ok: false });
    }
  });

  // ═══════════════════════════════════════════════════════════
  // APP LIFECYCLE: Install / Uninstall
  // ═══════════════════════════════════════════════════════════

  router.post('/ghl-app-lifecycle', ghlSignatureGuard, async (req, res) => {
    const { type } = req.body;

    switch (type) {
      case 'INSTALL':
        return await handleAppInstall(req.body, res);
      case 'UPDATE':
        // App scope/settings updated — re-record location mapping
        return await handleAppInstall(req.body, res);
      case 'UNINSTALL':
        return await handleAppUninstall(
          req.body,
          settingsService,
          telegramService,
          connectionManager,
          res,
        );
      default:
        console.warn(`Unknown app lifecycle event type: ${type}`);
        return res.json({ ok: true });
    }
  });

  return router;
}

async function handleAppInstall(payload, res) {
  const { locationId, companyId } = payload;
  console.log(`App installed for location: ${locationId}, company: ${companyId}`);

  if (locationId && companyId) {
    // Ensure the location is present in the company's location list so token
    // fallback works even if this INSTALL arrives before the company OAuth flow.
    // ($addToSet is safe — the OAuth flow stores the full company list separately.)
    await CompanyLocation.findOneAndUpdate(
      { companyId },
      { $addToSet: { locationIds: locationId } },
      { upsert: true },
    );

    // Create/reactivate a skeleton Installation row so this location is counted as
    // installed immediately — even before it connects a bot/phone or gets a token.
    // Tokens are still minted lazily on first use (getAccessToken falls back to the
    // company token). This makes Installation the accurate source for install count:
    // exactly the locations that installed the app, not all company sub-accounts.
    await Installation.findOneAndUpdate(
      { locationId },
      {
        companyId,
        status: 'active',
        $setOnInsert: {
          installedAt: new Date(),
          conversationProviderId: process.env.GHL_CONVERSATION_PROVIDER_ID || '',
        },
        // clear an uninstalled flag if this is a reinstall
        uninstalledAt: null,
      },
      { upsert: true },
    );
    console.log(`Installation recorded for location ${locationId}`);
  }

  res.json({ ok: true });
}

async function handleAppUninstall(
  payload,
  settingsService,
  telegramService,
  connectionManager,
  res,
) {
  const locationId = payload.locationId;
  console.log(`App uninstalled for location: ${locationId}`);

  // Config-driven safety net for the "accidental uninstall / reauth churn" case: for
  // locationIds listed in AppConfig 'preservePhoneOnUninstall', we DON'T tear down the
  // phone connection — the Telegram session stays live and a reinstall picks it straight
  // back up. Everything else (token archival, soft-delete, bot/webhook cleanup) still runs.
  // Empty/absent by default, so normal uninstalls are unaffected. Best-effort — a lookup
  // failure falls back to the normal (full teardown) behavior.
  let preservePhone = false;
  try {
    preservePhone = await AppConfig.hasValue('preservePhoneOnUninstall', locationId);
  } catch (cfgErr) {
    console.warn(`[Uninstall] preservePhoneOnUninstall lookup failed for ${locationId} (full teardown): ${cfgErr.message}`);
  }
  if (preservePhone) {
    console.log(`[Uninstall] Location ${locationId} is allowlisted — preserving phone connection across uninstall`);
  }

  try {
    const installation = await Installation.findOne({ locationId });

    if (installation) {
      // Archive tokens — only when they're still present. A duplicate/retried UNINSTALL webhook
      // (GHL sends these) finds the already-soft-deleted installation with empty tokens; archiving
      // empty strings fails the schema's `required` validation and would abort the rest of cleanup.
      // Archiving is best-effort and must never block the soft-delete + webhook teardown below.
      if (installation.accessToken && installation.refreshToken) {
        try {
          await ArchivedToken.create({
            companyId: installation.companyId,
            locationId,
            accessToken: installation.accessToken,
            refreshToken: installation.refreshToken,
            originalCreatedAt: installation.createdAt,
            originalExpiresAt: installation.tokenExpiresAt,
            deletedAt: new Date(),
            deletionReason: 'app_uninstall',
            uninstallWebhookData: payload,
            autoDeleteAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
          });
        } catch (archiveErr) {
          console.warn(`Token archive failed for ${locationId} (continuing cleanup):`, archiveErr.message);
        }
      }

      // Soft-delete installation
      await Installation.updateOne(
        { locationId },
        {
          status: 'uninstalled',
          uninstalledAt: new Date(),
          accessToken: '',
          refreshToken: '',
        },
      );

      // Clean up phone connection if active. Use phoneConfig (the true source of truth)
      // rather than connectionType, so a both-connected location is still cleaned up.
      // Skipped for allowlisted locations (preservePhone) so an accidental uninstall /
      // reauth churn doesn't drop the live Telegram session — a reinstall resumes it with
      // no re-login. Syncing still pauses meanwhile (tokens were cleared above).
      if (installation.phoneConfig?.isActive && !preservePhone) {
        try {
          await connectionManager.disconnect(locationId);
        } catch (err) {
          console.warn(`Failed to disconnect phone for ${locationId}:`, err.message);
        }
        await Installation.updateOne({ locationId }, { phoneConfig: null, $pull: { connectionTypes: 'phone' } });
      }
    }

    // Clean up Telegram bot (webhook + config) — skipped for allowlisted locations so a
    // both-connected location keeps its bot too and a reinstall resumes everything.
    if (!preservePhone) {
      const botToken = await settingsService.getBotToken(locationId);
      if (botToken) {
        await telegramService.deleteWebhook(botToken);
      }
      await Installation.updateOne({ locationId }, { telegramConfig: null });
    }

    // Clean up any pending phone auth sessions (transient half-finished logins — always
    // safe to drop; this is NOT the live session, which lives in phoneConfig).
    await PhoneAuthSession.deleteOne({ locationId });

    // Update referral status
    await Referral.updateMany(
      { locationId, status: 'installed' },
      { status: 'uninstalled', uninstalledAt: new Date() },
    );

    console.log(`Soft-delete cleanup complete for location: ${locationId}`);
  } catch (error) {
    console.error(`Uninstall cleanup failed for ${locationId} | ${formatError(error)}`);
  }

  res.json({ ok: true });
}

module.exports = { createWebhooksRouter };
