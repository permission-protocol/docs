/**
 * Scenario: Messaging Customers
 * 
 * Checks for an approval requirement without assuming who must review.
 */

import { PermissionRouter, type ExecuteResult } from '@permission-protocol/sdk';
import { sendCampaignMessage, type SendResult, type SendCampaignInput } from '../mock-tools/messaging.js';
import { checkDecision } from '../decision.js';
import { formatResult } from '../output.js';

export const SCENARIO_NAME = 'Messaging Customers';
export const TOOL = 'messaging.send';
export const OPERATION = 'send_campaign_message';
export const EXPECTED_STATUS = 'REQUIRES_APPROVAL';

const input: SendCampaignInput = {
  audienceId: 'segment_all_customers',
  subject: 'Important Update: New Feature Launch!',
  body: 'Dear valued customer, we are excited to announce...',
};

export async function run(tenantId: string, agentId: string): Promise<ExecuteResult<unknown>["status"]> {
  console.log(formatResult({
    scenarioName: SCENARIO_NAME,
    tool: TOOL,
    operation: OPERATION,
    phase: 'REQUESTING',
    input,
  }));

  const result: ExecuteResult<SendResult> = await PermissionRouter.execute({
    tenantId,
    agentId,
    tool: 'messaging',
    operation: 'send_campaign_message',
    input,
    reversibility: 'IRREVERSIBLE',
    metadata: {
      audienceSize: 'all_customers',
      messageType: 'marketing',
    },
  });

  const statusMatch = checkDecision(result, EXPECTED_STATUS);

  console.log(formatResult({
    scenarioName: SCENARIO_NAME,
    tool: TOOL,
    operation: OPERATION,
    phase: 'RESULT',
    result,
    expectedStatus: EXPECTED_STATUS,
    statusMatch,
  }));

  // If approved, we would execute the tool
  if (result.status === 'APPROVED') {
    const toolResult = await sendCampaignMessage(input);
    console.log(`  Local mock result: ${JSON.stringify(toolResult)}`);
  }
  return result.status;
}
