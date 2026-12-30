// Errors returned by the auth/data actions below. Supabase AuthError and
// PostgrestError, plain Errors, and values caught from a throw all reach the UI
// through here, and callers only ever read `message`.
export type ActionError = { message?: string } | null;

export interface Profile {
  id: string;
  username: string;
  discriminator: number;
  display_name: string | null;
  seen_tips: string[];
  created_at: string;
  updated_at: string;
}

export interface Homegame {
  id: string;
  user_id: string;
  name: string;
  currency: string;
  icon_id: string | null;
  disabled_badges: string[] | null;
  created_at: string;
  updated_at: string;
}

export type HomegameRole = 'owner' | 'admin' | 'member';

export interface HomegameMember {
  id: string;
  homegame_id: string;
  user_id: string;
  role: HomegameRole;
  created_at: string;
}

export interface HomegameMemberWithProfile extends HomegameMember {
  profile: Profile;
}

export interface HomegameWithRole extends Homegame {
  role: HomegameRole;
}

export interface InviteCode {
  id: string;
  homegame_id: string;
  code: string;
  created_by: string;
  expires_at: string | null;
  max_uses: number | null;
  uses_count: number;
  is_active: boolean;
  created_at: string;
}

export interface Player {
  id: string;
  homegame_id: string;
  name: string;
  is_active: boolean;
  user_id: string | null;
  /** The chip they picked; none means one is dealt by join order. */
  chip?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Session {
  id: string;
  homegame_id: string;
  date: string;
  notes: string | null;
  is_settled: boolean;
  created_at: string;
  updated_at: string;
}

export interface SessionPlayer {
  id: string;
  session_id: string;
  player_id: string;
  buy_in: number;
  cash_out: number;
  created_at: string;
  updated_at: string;
}

export interface SessionPlayerWithDetails extends SessionPlayer {
  player: Player;
}

export interface SessionPayment {
  id: string;
  session_id: string;
  from_player_id: string;
  to_player_id: string;
  amount: number;
  created_at: string;
}

export interface SessionPaymentWithDetails extends SessionPayment {
  from_player: Player;
  to_player: Player;
}

/** Shape used when creating/updating a session and when stored on a live session. */
export interface SessionPaymentInput {
  from_player_id: string;
  to_player_id: string;
  amount: number;
}

export interface SessionWithPlayers extends Session {
  session_players: SessionPlayerWithDetails[];
  /** Payments made during the game. Empty when none were recorded. */
  session_payments: SessionPaymentWithDetails[];
}

export interface LiveSessionPlayer {
  player_id: string;
  buy_in: number;
  /** Set when the player has left the table. Undefined while still seated. */
  cash_out?: number;
}

export type LiveSessionPayment = SessionPaymentInput;

export interface LiveSession {
  id: string;
  homegame_id: string;
  started_by: string | null;
  started_at: string;
  default_buy_in: number;
  notes: string | null;
  players: LiveSessionPlayer[];
  payments: LiveSessionPayment[];
  created_at: string;
  updated_at: string;
}

export interface PlayerStats {
  player: Player;
  totalBuyIn: number;
  totalCashOut: number;
  netProfit: number;
  sessionsPlayed: number;
  avgProfit: number;
}

/** One line of a Settlement: who pays whom, with the Players' records. */
export interface SessionTransfer {
  from: Player;
  to: Player;
  amount: number;
}

export type ClaimStatus = 'pending' | 'approved' | 'rejected';

export interface PlayerClaimRequest {
  id: string;
  player_id: string;
  user_id: string;
  status: ClaimStatus;
  created_at: string;
  updated_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
}

export interface PlayerClaimRequestWithDetails extends PlayerClaimRequest {
  player: Player;
  profile: Profile;
}
