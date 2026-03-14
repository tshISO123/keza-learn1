
import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CurriculumService } from './curriculum.service';
import { 
  CreateSubjectDto, UpdateSubjectDto, 
  CreateTopicDto, CreateSubTopicDto, 
  CreateObjectiveDto, CreateStandardDto, CreateResourceDto 
} from './dto/curriculum.dto';
import { AtGuard } from '../common/guards/at.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../auth/dto/auth.dto';

@Controller('curriculum')
@UseGuards(AtGuard)
export class CurriculumController {
  constructor(private curriculumService: CurriculumService) {}

  // --- SUBJECTS ---

  @Post('subjects')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createSubject(@Body() dto: CreateSubjectDto) {
    return this.curriculumService.createSubject(dto);
  }

  @Get('subjects')
  getAllSubjects(@Query('skip') skip?: string, @Query('take') take?: string) {
    return this.curriculumService.getAllSubjects({
        skip: skip ? parseInt(skip) : undefined,
        take: take ? parseInt(take) : undefined
    });
  }

  @Get('subjects/:id')
  getSubjectById(@Param('id') id: string) {
    return this.curriculumService.getSubjectById(id);
  }

  @Patch('subjects/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  updateSubject(@Param('id') id: string, @Body() dto: UpdateSubjectDto) {
    return this.curriculumService.updateSubject(id, dto);
  }

  @Delete('subjects/:id')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  deleteSubject(@Param('id') id: string) {
    return this.curriculumService.deleteSubject(id);
  }

  // --- TOPICS & SUBTOPICS ---

  @Post('topics')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createTopic(@Body() dto: CreateTopicDto) {
    return this.curriculumService.createTopic(dto);
  }

  @Post('subtopics')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createSubTopic(@Body() dto: CreateSubTopicDto) {
    return this.curriculumService.createSubTopic(dto);
  }

  @Get('subtopics/:id')
  getSubTopicDetails(@Param('id') id: string) {
    return this.curriculumService.getSubTopicDetails(id);
  }

  // --- CONTENT ITEMS ---

  @Post('objectives')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createObjective(@Body() dto: CreateObjectiveDto) {
    return this.curriculumService.createObjective(dto);
  }

  @Post('standards')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createStandard(@Body() dto: CreateStandardDto) {
    return this.curriculumService.createStandard(dto);
  }

  @Post('resources')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  createResource(@Body() dto: CreateResourceDto) {
    return this.curriculumService.createResource(dto);
  }

  // --- ADMIN DASHBOARD VIEW ---

  @Get('tree')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN, Role.TEACHER)
  getFullTree() {
    return this.curriculumService.getFullCurriculumTree();
  }
}
