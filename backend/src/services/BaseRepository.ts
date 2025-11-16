import { Repository, FindOptionsWhere, FindManyOptions, FindOneOptions } from 'typeorm';
import { getCurrentTenantContext } from '../middleware/tenant';

/**
 * Base Repository with Automatic Tenant Isolation
 * 
 * This class implements the Global Query Filter pattern as described
 * in specification Section 1.2.
 * 
 * All queries automatically include the project_id filter to ensure
 * multi-tenant data isolation. This prevents developers from accidentally
 * leaking data between tenants.
 */

export class BaseRepository<T extends { project_id: number }> {
  constructor(private repository: Repository<T>) {}

  /**
   * Automatically add project_id filter to all queries
   */
  private addTenantFilter<W extends FindOptionsWhere<T>>(where?: W): W {
    const context = getCurrentTenantContext();
    if (!context) {
      // If no tenant context, return original where clause
      // This allows system-level queries (e.g., migrations, cron jobs)
      return where || ({} as W);
    }

    return {
      ...where,
      project_id: context.projectId
    } as W;
  }

  async find(options?: FindManyOptions<T>): Promise<T[]> {
    return this.repository.find({
      ...options,
      where: this.addTenantFilter(options?.where as FindOptionsWhere<T>)
    });
  }

  async findOne(options: FindOneOptions<T>): Promise<T | null> {
    return this.repository.findOne({
      ...options,
      where: this.addTenantFilter(options.where as FindOptionsWhere<T>)
    });
  }

  async findById(id: number, relations?: string[]): Promise<T | null> {
    return this.findOne({
      where: { id } as any,
      relations
    });
  }

  async save(entity: Partial<T>): Promise<T> {
    const context = getCurrentTenantContext();
    if (context && !entity.project_id) {
      entity.project_id = context.projectId;
    }
    return this.repository.save(entity as any);
  }

  async delete(where: FindOptionsWhere<T>): Promise<void> {
    await this.repository.delete(this.addTenantFilter(where));
  }

  /**
   * Get the underlying TypeORM repository for advanced queries
   * WARNING: Use with caution! Direct repository access bypasses tenant isolation.
   */
  getRepository(): Repository<T> {
    return this.repository;
  }
}

