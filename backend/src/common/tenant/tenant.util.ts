export type TenantUser = {
  orgId?: string | null;
  organizationId?: string | null;
  sub?: string;
  [key: string]: unknown;
};

export function resolveOrganizationId(user?: TenantUser, fallback: string | null = null): string | null {
  return (user?.orgId as string | null | undefined)
    ?? (user?.organizationId as string | null | undefined)
    ?? fallback;
}