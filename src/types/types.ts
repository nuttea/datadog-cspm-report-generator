
export interface Finding {
  id: string;
  type: string;
  attributes: {
    evaluation: string;
    evaluation_changed_at: string;
    resource: string;
    resource_type: string;
    resource_tags: string[];
    rule: {
      agent_rule_id: string;
      id: string;
      is_default: boolean;
      is_enabled: boolean;
      name: string;
      compliance_info: any[];
    };
    status: string;
    tags: string[];
    message: string;
  };
}

export interface ApiResponse {
  data: Finding[];
  meta: {
    page: {
      total_filtered_count: number;
    };
  };
}

export interface RuleDetails {
  name: string;
  message?: string;
  description: string;
  options?: {
    remediation?: {
      markdown: string;
    }
  }
}

export interface EnrichedFindingData {
  finding: Finding;
  details: RuleDetails;
}
