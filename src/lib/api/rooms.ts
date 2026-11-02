import { LIVE_ROOMS, type LiveRoom } from '../../constants/liveRooms';
import { isSupabaseConfigured, getSupabase } from '../supabase';

/**
 * Data layer for live rooms.
 *
 * Components call these functions, not Supabase directly. Without env vars,
 * mock data (constants) is returned, so the site still runs locally.
 */

interface RoomRow {
  id: string;
  title: string;
  game_type: string;
  dealer_name: string;
  icon: string;
  cv_score: string;
  health_status: 'healthy' | 'watch' | 'low';
  health_pct: number;
  bankroll_usdt: number;
  min_bet: number;
  max_bet: number;
  is_live: boolean;
}

function mapRoomRow(row: RoomRow): LiveRoom {
  return {
    id: row.id,
    title: row.title,
    gameType: (row.game_type as LiveRoom['gameType']) || 'blackjack',
    gameLabel: row.game_type ? row.game_type.charAt(0).toUpperCase() + row.game_type.slice(1) : 'Blackjack',
    dealerName: row.dealer_name,
    icon: row.icon || '🃏',
    cvScore: row.cv_score || 'CV 99%',
    health: { status: row.health_status || 'healthy', pct: row.health_pct ?? 100 },
    bankrollUsdt: row.bankroll_usdt ?? 0,
    minBet: row.min_bet ?? 0,
    maxBet: row.max_bet ?? 0
  };
}

export async function getLiveRooms(): Promise<LiveRoom[]> {
  if (!isSupabaseConfigured()) return LIVE_ROOMS;
  try {
    const { data, error } = await getSupabase()
      .from('rooms')
      .select('*')
      .eq('is_live', true);
    if (error || !data || data.length === 0) return LIVE_ROOMS;
    return (data as RoomRow[]).map(mapRoomRow);
  } catch {
    return LIVE_ROOMS;
  }
}

export async function getRoomById(id: string): Promise<LiveRoom | undefined> {
  if (!isSupabaseConfigured()) return LIVE_ROOMS.find((r) => r.id === id);
  try {
    const { data, error } = await getSupabase().from('rooms').select('*').eq('id', id).single();
    if (error || !data) return LIVE_ROOMS.find((r) => r.id === id);
    return mapRoomRow(data as RoomRow);
  } catch {
    return LIVE_ROOMS.find((r) => r.id === id);
  }
}
