import { Level } from '../../../domain/entities/Level.entity';
import { normalizeLocalizedText } from '../../../domain/entities/LocalizedText';
import { ILevelRepository } from '../../../domain/repositories/ILevelRepository';
import { Level as LevelModel, ILevel } from '../../../models/Level.model';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;

export class LevelRepository implements ILevelRepository {
  private toDomain(model: ILevel): Level {
    return Level.fromPersistence({
      id: model._id.toString(),
      title: normalizeLocalizedText(model.title),
      description: normalizeLocalizedText(model.description),
      order: model.order,
      isPublished: model.isPublished,
      createdBy: model.createdBy.toString(),
      createdAt: model.createdAt,
      updatedAt: model.updatedAt,
    });
  }

  async create(level: Level): Promise<Level> {
    const model = new LevelModel({
      title: level.title,
      description: level.description,
      order: level.order,
      isPublished: level.isPublished,
      createdBy: level.createdBy,
    });
    return this.toDomain(await model.save());
  }

  async findById(id: string): Promise<Level | null> {
    if (!OBJECT_ID.test(id)) return null;
    const model = await LevelModel.findById(id);
    return model ? this.toDomain(model) : null;
  }

  async findAll(options?: { publishedOnly?: boolean }): Promise<Level[]> {
    const query = options?.publishedOnly ? { isPublished: true } : {};
    const models = await LevelModel.find(query).sort({ order: 1, createdAt: 1 });
    return models.map((m) => this.toDomain(m));
  }

  async update(level: Level): Promise<Level> {
    const model = await LevelModel.findByIdAndUpdate(
      level.id,
      {
        title: level.title,
        description: level.description,
        order: level.order,
        isPublished: level.isPublished,
      },
      { returnDocument: 'after' }
    );
    if (!model) throw new Error('Level not found');
    return this.toDomain(model);
  }

  async delete(id: string): Promise<boolean> {
    if (!OBJECT_ID.test(id)) return false;
    return (await LevelModel.findByIdAndDelete(id)) !== null;
  }

  async maxOrder(): Promise<number> {
    const [top] = await LevelModel.find().sort({ order: -1 }).limit(1);
    return top ? top.order : 0;
  }
}
