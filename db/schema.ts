import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';
export const engineerUsers=sqliteTable('engineer_users',{
  username:text('username').primaryKey(),name:text('name').notNull(),active:integer('active').notNull().default(1),allMachines:integer('all_machines').notNull().default(1),machines:text('machines').notNull().default('[]'),createdAt:text('created_at').notNull(),updatedAt:text('updated_at').notNull(),
});
export const fileCleanup=sqliteTable('file_cleanup',{key:text('key').primaryKey(),createdAt:text('created_at').notNull()});
export const adminRecovery=sqliteTable('admin_recovery',{
  codeHash:text('code_hash').primaryKey(),createdAt:text('created_at').notNull(),usedAt:text('used_at'),claim:text('claim'),
});
export const credentials=sqliteTable('role_credentials',{
  role:text('role').primaryKey(),password:text('password').notNull(),version:integer('version').notNull().default(1),updatedAt:text('updated_at').notNull(),
});
export const sessions=sqliteTable('sessions',{
  token:text('token').primaryKey(),role:text('role').notNull(),name:text('name').notNull(),roleVersion:integer('role_version').notNull(),csrf:text('csrf').notNull(),expiresAt:integer('expires_at').notNull(),
});
export const rateLimits=sqliteTable('rate_limits',{
  key:text('key').primaryKey(),attempts:integer('attempts').notNull().default(0),expiresAt:integer('expires_at').notNull(),
});
export const projects=sqliteTable('projects',{
  id:text('id').primaryKey(),name:text('name').notNull(),start:text('start_date').notNull(),end:text('end_date').notNull(),status:text('status').notNull().default('Active'),customerVisible:integer('customer_visible').notNull().default(0),revision:integer('revision').notNull().default(1),createdBy:text('created_by').notNull(),updatedBy:text('updated_by').notNull(),updatedAt:text('updated_at').notNull(),deletedAt:text('deleted_at'),
});
export const parts=sqliteTable('parts',{
  id:text('id').primaryKey(),projectId:text('project_id').notNull().references(()=>projects.id),data:text('data').notNull(),version:integer('version').notNull().default(1),owner:text('owner').notNull().default(''),modifiedAt:text('modified_at').notNull().default(''),mutation:text('mutation').notNull(),
},t=>[index('parts_project').on(t.projectId)]);
export const issues=sqliteTable('issues',{
  id:text('id').primaryKey(),projectId:text('project_id').notNull().references(()=>projects.id),partId:text('part_id').notNull().references(()=>parts.id),data:text('data').notNull(),version:integer('version').notNull().default(1),owner:text('owner').notNull(),modifiedAt:text('modified_at').notNull(),mutation:text('mutation').notNull(),
},t=>[index('issues_project').on(t.projectId)]);
export const notes=sqliteTable('notes',{
  id:text('id').primaryKey(),projectId:text('project_id').notNull().references(()=>projects.id),data:text('data').notNull(),version:integer('version').notNull().default(1),owner:text('owner').notNull(),modifiedAt:text('modified_at').notNull(),mutation:text('mutation').notNull(),
},t=>[index('notes_project').on(t.projectId)]);
export const audit=sqliteTable('audit',{
  id:text('id').primaryKey(),projectId:text('project_id'),entityId:text('entity_id'),action:text('action').notNull(),name:text('name').notNull(),role:text('role').notNull(),detail:text('detail').notNull(),createdAt:text('created_at').notNull(),
},t=>[index('audit_project_time').on(t.projectId,t.createdAt)]);

export const importBackups=sqliteTable('import_backups',{id:text('id').primaryKey(),projectId:text('project_id').notNull().references(()=>projects.id),name:text('name').notNull(),machine:text('machine').notNull(),digest:text('digest').notNull(),objectKey:text('object_key').notNull(),size:integer('size').notNull(),createdAt:text('created_at').notNull()});
