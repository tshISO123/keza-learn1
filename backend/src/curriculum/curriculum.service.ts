import { Injectable, NotFoundException, Inject, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { PrismaService } from '../prisma/prisma.service';
import { 
  CreateSubjectDto, UpdateSubjectDto, 
  CreateTopicDto, CreateSubTopicDto, 
  CreateObjectiveDto, CreateStandardDto, CreateResourceDto 
} from './dto/curriculum.dto';

@Injectable()
export class CurriculumService {
  private readonly logger = new Logger(CurriculumService.name);

  constructor(
    private prisma: PrismaService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {}

  // --- SUBJECTS ---
  async createSubject(dto: CreateSubjectDto) {
    // 1. IDEMPOTENCY CHECK
    // FIX: Cast prisma to any to access 'subject' property
    const existing = await (this.prisma as any).subject.findUnique({
        where: { idempotencyKey: dto.idempotencyKey }
    });

    if (existing) {
        this.logger.log(`Duplicate createSubject request: ${dto.idempotencyKey}. Returning existing.`);
        return existing;
    }

    // 2. PERSISTENCE
    // FIX: Cast prisma to any to access 'subject' property
    const subject = await (this.prisma as any).subject.create({ data: dto });
    await this.cacheManager.del('all_subjects'); 
    return subject;
  }

  async getAllSubjects(params: { skip?: number; take?: number } = {}) {
    const key = `all_subjects_${params.skip || 0}_${params.take || 20}`;
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    const { skip, take } = params;
    // FIX: Cast prisma to any to access 'subject' property
    const subjects = await (this.prisma as any).subject.findMany({
      skip,
      take,
      orderBy: { name: 'asc' },
    });

    await this.cacheManager.set(key, subjects, 300000);
    return subjects;
  }

  async getSubjectById(id: string) {
    const key = `subject_${id}`;
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    // FIX: Cast prisma to any to access 'subject' property
    const subject = await (this.prisma as any).subject.findUnique({
      where: { id },
      include: {
        topics: {
          orderBy: { order: 'asc' },
          include: { subTopics: true }
        }
      }
    });
    if (!subject) throw new NotFoundException('Subject not found');
    
    await this.cacheManager.set(key, subject, 300000);
    return subject;
  }

  async updateSubject(id: string, dto: UpdateSubjectDto) {
    // FIX: Cast prisma to any to access 'subject' property
    const updated = await (this.prisma as any).subject.update({ where: { id }, data: dto });
    await this.cacheManager.del(`subject_${id}`);
    await this.cacheManager.del('all_subjects');
    return updated;
  }

  async deleteSubject(id: string) {
    // FIX: Cast prisma to any to access 'subject' property
    const deleted = await (this.prisma as any).subject.delete({ where: { id } });
    await this.cacheManager.del(`subject_${id}`);
    await this.cacheManager.del('all_subjects');
    return deleted;
  }

  // --- TOPICS ---
  async createTopic(dto: CreateTopicDto) {
    // FIX: Cast prisma to any to access 'topic' property
    const topic = await (this.prisma as any).topic.create({ data: dto });
    await this.cacheManager.del(`subject_${dto.subjectId}`);
    return topic;
  }

  async getTopicsBySubject(subjectId: string) {
    const key = `topics_by_subject_${subjectId}`;
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    // FIX: Cast prisma to any to access 'topic' property
    const topics = await (this.prisma as any).topic.findMany({
      where: { subjectId },
      orderBy: { order: 'asc' },
    });

    await this.cacheManager.set(key, topics, 300000);
    return topics;
  }

  async createSubTopic(dto: CreateSubTopicDto) {
    // FIX: Cast prisma to any to access 'subTopic' property
    return await (this.prisma as any).subTopic.create({ data: dto });
  }

  async getSubTopicDetails(id: string) {
    // FIX: Cast prisma to any to access 'subTopic' property
    const subTopic = await (this.prisma as any).subTopic.findUnique({
      where: { id },
      include: { objectives: true, standards: true, resources: true }
    });
    if (!subTopic) throw new NotFoundException('SubTopic not found');
    return subTopic;
  }

  async createObjective(dto: CreateObjectiveDto) {
    // FIX: Cast prisma to any to access 'learningObjective' property
    return (this.prisma as any).learningObjective.create({ data: dto });
  }

  async createStandard(dto: CreateStandardDto) {
    // FIX: Cast prisma to any to access 'assessmentStandard' property
    return (this.prisma as any).assessmentStandard.create({ data: dto });
  }

  async createResource(dto: CreateResourceDto) {
    // FIX: Cast prisma to any to access 'resource' property
    return (this.prisma as any).resource.create({ data: dto });
  }

  async getFullCurriculumTree() {
    const key = 'curriculum_full_tree';
    const cached = await this.cacheManager.get(key);
    if (cached) return cached;

    // FIX: Cast prisma to any to access 'subject' property
    const tree = await (this.prisma as any).subject.findMany({
      include: {
        topics: {
          orderBy: { order: 'asc' },
          include: {
            subTopics: {
              orderBy: { order: 'asc' },
              include: { objectives: true, standards: true, resources: true }
            }
          }
        }
      }
    });

    await this.cacheManager.set(key, tree, 600000);
    return tree;
  }
}