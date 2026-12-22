import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, Length } from 'class-validator';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import type { Request } from 'express';
import { ROLES, type AuthUser, type Role } from '@equora/shared';
import { CurrentUser, Roles } from '../common/decorators/index.js';
import { UsersService } from './users.service.js';

class UpdateProfileDto { @IsOptional() @IsString() @Length(2, 80) displayName?: string }
class GrantRoleDto { @IsIn(ROLES as readonly string[]) role!: Role }
class ListQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}

@ApiTags('users') @ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me') me(@CurrentUser() u: AuthUser) { return this.users.profile(u.id); }
  @Patch('me') update(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfileDto) { return this.users.updateProfile(u.id, dto.displayName); }

  @Roles('ADMIN') @Get() list(@Query() q: ListQuery) { return this.users.list(q.page, q.pageSize); }

  /** Role assignment is a privileged, audited operation. */
  @Roles('ADMIN') @Post(':id/roles')
  grant(@CurrentUser() actor: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: GrantRoleDto, @Req() req: Request) {
    return this.users.grantRole(actor.id, id, dto.role, req.ip);
  }
}
