export interface User {
  id: string;
  username: string;
  display_name: string | null;
  email: string | null;
  telegram_chat_id: number | null;
  is_counsellor: boolean;
  is_admin: boolean;
  account_approved: boolean;
  counsellor_requested: boolean;
  created_at: string;
}

export interface CounsellorAssignment {
  id: string;
  mentee_id: string;
  counsellor_id: string;
  counsellor_approved: boolean;
  admin_approved: boolean;
  created_at: string;
  mentee?: User;
  counsellor?: User;
}

export interface ActivityOption {
  id: string;
  category: string;
  option_value: string;
  sort_order: number;
  created_at: string;
}

export interface SadhanaLog {
  id: string;
  user_id: string;
  log_date: string;
  selected_data: Record<string, string>;
  created_at: string;
  user?: User;
}

export interface DashboardStats {
  totalUsers: number;
  activeCounsellors: number;
  todaySubmissions: number;
  totalApproved: number;
  pendingApprovals: number;
}
