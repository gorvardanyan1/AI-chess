import { Game } from '../../domain/entities/Game.entity';
import { IUserRepository } from '../../domain/repositories/IUserRepository';

/** Applies a completed game's outcome to both players' win/loss/draw stats.
 * Shared by every path that can complete a game (AI moves over HTTP, PvP
 * moves/resign/forfeit over the socket layer) so stats stay consistent
 * regardless of which transport ended the game. */
export async function recordGameResult(game: Game, userRepository: IUserRepository): Promise<void> {
  const updates: Array<{ userId?: string; outcome: 'win' | 'loss' | 'draw' }> = [];

  if (game.result === 'draw') {
    if (game.whitePlayerId) updates.push({ userId: game.whitePlayerId, outcome: 'draw' });
    if (game.blackPlayerId) updates.push({ userId: game.blackPlayerId, outcome: 'draw' });
  } else if (game.result) {
    const winnerId = game.result === 'white' ? game.whitePlayerId : game.blackPlayerId;
    const loserId = game.result === 'white' ? game.blackPlayerId : game.whitePlayerId;
    if (winnerId) updates.push({ userId: winnerId, outcome: 'win' });
    if (loserId) updates.push({ userId: loserId, outcome: 'loss' });
  }

  for (const update of updates) {
    if (!update.userId) continue;
    const user = await userRepository.findById(update.userId);
    if (user) {
      user.recordGameResult(update.outcome);
      await userRepository.update(user);
    }
  }
}
