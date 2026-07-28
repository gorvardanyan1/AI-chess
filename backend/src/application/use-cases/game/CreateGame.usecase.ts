import { Game } from '../../../domain/entities/Game.entity';
import { IGameRepository } from '../../../domain/repositories/IGameRepository';
import { ISiteSettingsRepository } from '../../../domain/repositories/ISiteSettingsRepository';
import { CreateGameDTO, GameResponseDTO } from '../../dto/game.dto';
import { toGameResponseDTO } from './toGameResponseDTO';

export class CreateGameUseCase {
  constructor(
    private gameRepository: IGameRepository,
    private settingsRepository: ISiteSettingsRepository
  ) {}

  async execute(userId: string, dto: CreateGameDTO): Promise<GameResponseDTO> {
    if (dto.opponent !== 'ai') {
      throw new Error('Use the matchmaking flow to start a game against another player');
    }

    const settings = await this.settingsRepository.getOrCreateDefault();
    const existingActive = await this.gameRepository.findActiveByPlayer(userId);
    if (existingActive.length >= settings.maxConcurrentGames) {
      throw new Error(`You can only have ${settings.maxConcurrentGames} concurrent games`);
    }

    const difficulty = dto.aiDifficulty ?? settings.aiDifficulty.default;
    if (difficulty < settings.aiDifficulty.min || difficulty > settings.aiDifficulty.max) {
      throw new Error(`AI difficulty must be between ${settings.aiDifficulty.min} and ${settings.aiDifficulty.max}`);
    }

    const userPlaysWhite =
      dto.color === 'random' || dto.color === undefined
        ? Math.random() < 0.5
        : dto.color === 'white';

    const game = Game.createNew({
      whitePlayerId: userPlaysWhite ? userId : undefined,
      blackPlayerId: userPlaysWhite ? undefined : userId,
      isWhiteAI: !userPlaysWhite,
      isBlackAI: userPlaysWhite,
      aiDifficulty: difficulty,
      timeControl: dto.timeControl ?? settings.defaultTimeControl,
    });

    const saved = await this.gameRepository.create(game);
    return toGameResponseDTO(saved);
  }
}
