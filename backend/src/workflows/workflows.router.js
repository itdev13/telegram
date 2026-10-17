const { Router } = require('express');
const { toGhlActionMessage } = require('./action-errors');

function createWorkflowsRouter(workflowsService, billingService) {
  const router = Router();

  /**
   * Return a structured error to GHL with 400 so the workflow step shows as failed.
   * GHL displays the `message` field in the execution history, so we translate raw
   * Telegram/axios errors into clear, actionable guidance (toGhlActionMessage) instead
   * of leaking "Request failed with status code 400".
   */
  function actionError(res, error) {
    const message = toGhlActionMessage(error);
    return res.status(400).json({ success: false, message, error: message });
  }

  function logPayload(action, payload) {
    console.log(`[Action:${action}] location=${payload.extras?.locationId} contact=${payload.extras?.contactId || '-'} data=${JSON.stringify(payload.data ?? payload.inputData ?? {})}`);
  }

  /**
   * Charge-first for workflow actions. Charges the wallet BEFORE the action runs.
   * If the charge fails (e.g. insufficient funds), throws so the caller's catch
   * returns a failed step to GHL and the action is NOT performed. Config gaps
   * (meter not set) and internal-testing don't block.
   */
  async function chargeFirst(actionType, payload) {
    if (!billingService) return;
    const locationId = payload.extras?.locationId;
    const companyId = payload.extras?.companyId;
    if (!locationId || !companyId) return;

    const charge = await billingService.chargeForAction({ locationId, companyId, actionType });
    if (charge.internalTesting) {
      console.log(`[Billing] ${actionType} — internal company, charge skipped (record created)`);
      return;
    }
    if (billingService.shouldProceedAfterCharge(charge)) {
      if (charge.success) console.log(`[Billing] ${actionType} charge OK: ${charge.chargeId}`);
      return;
    }
    // Real charge failure — block the action, with a message that matches the actual cause.
    console.warn(`[Billing] ${actionType} blocked — charge failed: ${charge.error}`);
    const msg = charge.insufficientFunds
      ? 'Wallet has insufficient funds — top up the GHL wallet to resume this action.'
      : 'Billing could not process this action. Please try again, or contact support if it persists.';
    throw new Error(msg);
  }

  // ═══════════════════════════════════════════════════════════
  // HEALTH CHECK - verify this route is reachable
  // ═══════════════════════════════════════════════════════════

  router.get('/health', (req, res) => {
    console.log('[Workflows] Health check hit');
    res.json({ status: 'ok', module: 'workflows' });
  });

  // ═══════════════════════════════════════════════════════════
  // TRIGGER SUBSCRIPTIONS
  // ═══════════════════════════════════════════════════════════

  router.post('/triggers/subscriptions', async (req, res) => {
    const payload = req.body;

    console.log(
      `Trigger subscription received: ${payload.triggerData?.eventType} for key=${payload.meta?.key}`,
    );

    try {
      const result = await workflowsService.handleSubscription(payload);
      res.json(result);
    } catch (error) {
      console.error(`Trigger subscription failed: ${error.message}`);
      actionError(res, error);
    }
  });

  // ═══════════════════════════════════════════════════════════
  // ACTIONS
  // ═══════════════════════════════════════════════════════════

  router.post('/actions/send-message', async (req, res) => {
    const payload = req.body;
    logPayload('send-message', payload);
    try {
      await chargeFirst('send_message_user', payload);
      const result = await workflowsService.executeSendMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action send-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  // ═══════════════════════════════════════════════════════════
  // BOT ACTIONS (Advanced)
  // ═══════════════════════════════════════════════════════════

  router.post('/actions/send-buttons', async (req, res) => {
    const payload = req.body;
    logPayload('send-buttons', payload);
    try {
      await chargeFirst('send_message_user', payload);
      const result = await workflowsService.executeSendButtons(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action send-buttons failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/forward-message', async (req, res) => {
    const payload = req.body;
    logPayload('forward-message', payload);
    try {
      await chargeFirst('send_message_user', payload);
      const result = await workflowsService.executeForwardMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action forward-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/edit-message', async (req, res) => {
    const payload = req.body;
    logPayload('edit-message', payload);
    try {
      const result = await workflowsService.executeEditMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action edit-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/delete-message', async (req, res) => {
    const payload = req.body;
    logPayload('delete-message', payload);
    try {
      const result = await workflowsService.executeDeleteMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action delete-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  // ═══════════════════════════════════════════════════════════
  // PHONE ACTIONS
  // ═══════════════════════════════════════════════════════════

  router.post('/actions/send-phone-message', async (req, res) => {
    const payload = req.body;
    logPayload('send-phone-message', payload);
    try {
      await chargeFirst('send_message_user', payload);
      const result = await workflowsService.executeSendPhoneMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action send-phone-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/send-to-group', async (req, res) => {
    const payload = req.body;
    logPayload('send-to-group', payload);
    try {
      // Charge file rate if a file URL is present, otherwise message rate.
      const hasFile = !!(payload.inputData?.fileUrl || payload.inputData?.file_url);
      await chargeFirst(hasFile ? 'send_file_to_group' : 'send_message_group', payload);
      const result = await workflowsService.executeSendToGroup(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action send-to-group failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/send-reaction', async (req, res) => {
    const payload = req.body;
    logPayload('send-reaction', payload);
    try {
      await chargeFirst('send_reaction', payload);
      const result = await workflowsService.executeSendReaction(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action send-reaction failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/generate-invite-link', async (req, res) => {
    const payload = req.body;
    logPayload('generate-invite-link', payload);
    try {
      await chargeFirst('generate_invite_link', payload);
      const result = await workflowsService.executeGenerateInviteLink(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action generate-invite-link failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/pin-message', async (req, res) => {
    const payload = req.body;
    logPayload('pin-message', payload);
    try {
      const result = await workflowsService.executePinMessage(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action pin-message failed: ${error.message}`);
      actionError(res, error);
    }
  });

  // Acknowledge an inline-button tap (pairs with the Button Clicked trigger). Not billed.
  router.post('/actions/answer-callback', async (req, res) => {
    const payload = req.body;
    logPayload('answer-callback', payload);
    try {
      const result = await workflowsService.executeAnswerCallback(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action answer-callback failed: ${error.message}`);
      actionError(res, error);
    }
  });

  router.post('/actions/edit-group-permissions', async (req, res) => {
    const payload = req.body;
    logPayload('edit-group-permissions', payload);
    try {
      await chargeFirst('edit_group_permissions', payload);
      const result = await workflowsService.executeEditGroupPermissions(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action edit-group-permissions failed: ${error.message}`);
      actionError(res, error);
    }
  });

  // Remove a user from a group (e.g. plan cancelled, spam). Bot/phone must be admin.
  router.post('/actions/remove-from-group', async (req, res) => {
    const payload = req.body;
    logPayload('remove-from-group', payload);
    try {
      await chargeFirst('remove_from_group', payload);
      const result = await workflowsService.executeRemoveFromGroup(payload);
      res.json({ success: true, data: result });
    } catch (error) {
      console.error(`Action remove-from-group failed: ${error.message}`);
      actionError(res, error);
    }
  });

  return router;
}

module.exports = { createWorkflowsRouter };
