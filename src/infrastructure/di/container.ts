import 'server-only'
import { AuthenticateUserUseCase } from '@/core/use-cases/authenticate-user'
import { ChangePasswordUseCase } from '@/core/use-cases/change-password'
import { GetDeathDirectiveUseCase } from '@/core/use-cases/get-death-directive'
import { UpdateDeathDirectiveUseCase } from '@/core/use-cases/update-death-directive'
import { GetAuditLogUseCase } from '@/core/use-cases/get-audit-log'
import { ApprovePendingChangeUseCase } from '@/core/use-cases/approve-pending-change'
import { GetNotificationsUseCase } from '@/core/use-cases/get-notifications'
import { GetUnreadNotificationCountUseCase } from '@/core/use-cases/get-unread-notification-count'
import { GetPendingChangesUseCase } from '@/core/use-cases/get-pending-changes'
import { MarkAllNotificationsReadUseCase } from '@/core/use-cases/mark-all-notifications-read'
import { MarkNotificationReadUseCase } from '@/core/use-cases/mark-notification-read'
import { RejectPendingChangeUseCase } from '@/core/use-cases/reject-pending-change'
import { ReviewAllPendingChangesUseCase } from '@/core/use-cases/review-all-pending-changes'
import { CreateMemberUseCase } from '@/core/use-cases/create-member'
import { CreateTreeUseCase } from '@/core/use-cases/create-tree'
import { DeleteMemberUseCase } from '@/core/use-cases/delete-member'
import { DeleteTreeUseCase } from '@/core/use-cases/delete-tree'
import { ExplorePublicTreesUseCase } from '@/core/use-cases/explore-public-trees'
import { GetPublicTreeSummaryUseCase } from '@/core/use-cases/get-public-tree-summary'
import { ListIndexablePublicTreesUseCase } from '@/core/use-cases/list-indexable-public-trees'
import { FindCommonAncestorsUseCase } from '@/core/use-cases/find-common-ancestors'
import { FindKinshipUseCase } from '@/core/use-cases/find-kinship'
import { GetFamilyGraphUseCase } from '@/core/use-cases/get-family-graph'
import { GetTreeDeletionImpactUseCase } from '@/core/use-cases/get-tree-deletion-impact'
import { GetTreeSettingsUseCase } from '@/core/use-cases/get-tree-settings'
import { GetMemberFormUseCase } from '@/core/use-cases/get-member-form'
import { GetMemberProfileUseCase } from '@/core/use-cases/get-member-profile'
import { GetTreeOverviewUseCase } from '@/core/use-cases/get-tree-overview'
import { ListTreeMembersUseCase } from '@/core/use-cases/list-tree-members'
import { ListUserTreesUseCase } from '@/core/use-cases/list-user-trees'
import { RegisterUserUseCase } from '@/core/use-cases/register-user'
import { RequestPasswordResetUseCase } from '@/core/use-cases/request-password-reset'
import type { RateLimiter } from '@/core/use-cases/ports/rate-limiter'
import { SearchPublicMembersUseCase } from '@/core/use-cases/search-public-members'
import { ToggleMemberDiscoverableUseCase } from '@/core/use-cases/toggle-member-discoverable'
import { SetMemberVisibilityMaskUseCase } from '@/core/use-cases/set-member-visibility-mask'
import { UpdateMemberUseCase } from '@/core/use-cases/update-member'
import { UpdateTreeUseCase } from '@/core/use-cases/update-tree'
import { ResetPasswordUseCase } from '@/core/use-cases/reset-password'
import { businessWritesEnabled } from '@/infrastructure/config/business-writes'
import { requireServerEnv } from '@/infrastructure/config/server-env'
import { lazy } from '@/infrastructure/di/lazy'
import {
  contactRequestUseCases,
  type ContactRequestWriteDeps,
} from '@/infrastructure/di/contact-request-use-cases'
import {
  crossTreeUseCases,
  type CrossTreeWriteDeps,
} from '@/infrastructure/di/cross-tree-use-cases'
import {
  invitationUseCases,
  type InvitationWriteDeps,
} from '@/infrastructure/di/invitation-use-cases'
import { configuredPhotoStorage, photoUseCases } from '@/infrastructure/di/photo-use-cases'
import { SharpPhotoProcessor } from '@/infrastructure/images/sharp-photo-processor'
import { unionUseCases, type TreeContentWriteDeps } from '@/infrastructure/di/union-use-cases'
import { appLogger } from '@/infrastructure/logging/console-logger'
import { ResendDelivery } from '@/infrastructure/mail/resend-delivery'
import { ResendInvitationMailer } from '@/infrastructure/mail/resend-invitation-mailer'
import { ResendPasswordResetMailer } from '@/infrastructure/mail/resend-password-reset-mailer'
import { ResendPendingChangeAlertMailer } from '@/infrastructure/mail/resend-pending-change-alert-mailer'
import { getPrismaClient } from '@/infrastructure/persistence/prisma/client'
import { PrismaAuditLogReader } from '@/infrastructure/persistence/prisma/prisma-audit-log-reader'
import { PrismaConnectionRequestReader } from '@/infrastructure/persistence/prisma/prisma-connection-request-reader'
import { PrismaConnectionRequestWriter } from '@/infrastructure/persistence/prisma/prisma-connection-request-writer'
import { PrismaContactRequestReader } from '@/infrastructure/persistence/prisma/prisma-contact-request-reader'
import { PrismaCrossTreeLinkReader } from '@/infrastructure/persistence/prisma/prisma-cross-tree-link-reader'
import { PrismaCrossTreeSuggestionReader } from '@/infrastructure/persistence/prisma/prisma-cross-tree-suggestion-reader'
import { PrismaDiscoverableMemberDirectory } from '@/infrastructure/persistence/prisma/prisma-discoverable-member-directory'
import { PrismaFamilyReader } from '@/infrastructure/persistence/prisma/prisma-family-reader'
import { PrismaInvitationReader } from '@/infrastructure/persistence/prisma/prisma-invitation-reader'
import { PrismaMemberClaimReader } from '@/infrastructure/persistence/prisma/prisma-member-claim-reader'
import { RequestScopedFamilyReader } from '@/infrastructure/persistence/request-scoped-family-reader'
import { PrismaUnitOfWork } from '@/infrastructure/persistence/prisma/prisma-unit-of-work'
import { PrismaPublicMemberDirectory } from '@/infrastructure/persistence/prisma/prisma-public-member-directory'
import { PrismaPublicTreeCatalog } from '@/infrastructure/persistence/prisma/prisma-public-tree-catalog'
import { PrismaNotificationReader } from '@/infrastructure/persistence/prisma/prisma-notification-reader'
import { PrismaNotificationWriter } from '@/infrastructure/persistence/prisma/prisma-notification-writer'
import { PrismaPendingChangeReader } from '@/infrastructure/persistence/prisma/prisma-pending-change-reader'
import { PrismaTreeMemberPool } from '@/infrastructure/persistence/prisma/prisma-tree-member-pool'
import { PrismaTreeReader } from '@/infrastructure/persistence/prisma/prisma-tree-reader'
import { PrismaUserRepository } from '@/infrastructure/persistence/prisma/prisma-user-repository'
import { isAttemptAllowed, type AttemptKey } from '@/infrastructure/rate-limiting/attempt-guard'
import { InMemoryRateLimiter } from '@/infrastructure/rate-limiting/in-memory-rate-limiter'
import {
  RATE_LIMIT_POLICIES,
  type RateLimitPolicyName,
} from '@/infrastructure/rate-limiting/rate-limit-policies'
import { UpstashRateLimiter } from '@/infrastructure/rate-limiting/upstash-rate-limiter'
import { Redis } from '@upstash/redis'
import { BcryptjsPasswordHasher } from '@/infrastructure/security/bcryptjs-password-hasher'
import { CryptoTokenGenerator } from '@/infrastructure/security/crypto-token-generator'
import { SystemClock } from '@/infrastructure/system/system-clock'
import { UuidIdGenerator } from '@/infrastructure/system/uuid-id-generator'

const globalForRateLimiters = globalThis as unknown as { ifumbRateLimiters?: RateLimiters }

type RateLimiters = Readonly<Record<RateLimitPolicyName, RateLimiter>>

const users = lazy(() => new PrismaUserRepository(getPrismaClient()))
const trees = lazy(() => new PrismaTreeReader(getPrismaClient()))
const publicTreeCatalog = lazy(() => new PrismaPublicTreeCatalog(getPrismaClient()))
const families = lazy(
  () => new RequestScopedFamilyReader(new PrismaFamilyReader(getPrismaClient())),
)
const pendingChanges = lazy(() => new PrismaPendingChangeReader(getPrismaClient()))
const invitationReader = lazy(() => new PrismaInvitationReader(getPrismaClient()))
const memberClaims = lazy(() => new PrismaMemberClaimReader(getPrismaClient()))
const discoverableMemberDirectory = lazy(
  () => new PrismaDiscoverableMemberDirectory(getPrismaClient()),
)
const contactRequestReader = lazy(() => new PrismaContactRequestReader(getPrismaClient()))
const crossTreeSuggestionReader = lazy(() => new PrismaCrossTreeSuggestionReader(getPrismaClient()))
const connectionRequestReader = lazy(() => new PrismaConnectionRequestReader(getPrismaClient()))
// reason: standalone, never through the unit of work — the lazy expiry sweep is not a business
// write and does not belong in that transaction (see `ports/unit-of-work.ts`).
const connectionRequestWriter = lazy(() => new PrismaConnectionRequestWriter(getPrismaClient()))
const crossTreeLinkReader = lazy(() => new PrismaCrossTreeLinkReader(getPrismaClient()))
const treeMemberPool = lazy(() => new PrismaTreeMemberPool(getPrismaClient()))
const notificationReader = lazy(() => new PrismaNotificationReader(getPrismaClient()))
// reason: standalone, never through the unit of work — marking a notification read is not a
// business write and does not belong in that transaction (see `ports/unit-of-work.ts`).
const notificationWriter = lazy(() => new PrismaNotificationWriter(getPrismaClient()))
const unitOfWork = lazy(
  () => new PrismaUnitOfWork(getPrismaClient(), { writesEnabled: businessWritesEnabled() }),
)
const ids = lazy(() => new UuidIdGenerator())
const treeContentWrites = (): TreeContentWriteDeps => ({
  trees: trees(),
  families: families(),
  unitOfWork: unitOfWork(),
  ids: ids(),
  clock: clock(),
  logger: appLogger,
  storage: configuredPhotoStorage(),
  users: users(),
  pendingChanges: pendingChanges(),
  // reason: a getter, not a resolved value — this object is also handed to read-only use cases
  // (forms, photos, child links) that never touch `.mailer`. A resolved value would construct the
  // Resend mailer, and so require RESEND_API_KEY/RESEND_FROM, on every one of those reads too.
  get mailer() {
    return pendingChangeAlertMailer()
  },
})
const invitationWrites = (): InvitationWriteDeps => ({
  trees: trees(),
  families: families(),
  invitations: invitationReader(),
  memberClaims: memberClaims(),
  users: users(),
  unitOfWork: unitOfWork(),
  ids: ids(),
  tokens: new CryptoTokenGenerator(),
  clock: clock(),
  logger: appLogger,
  // reason: a getter, not a resolved value — `listCollaborators`, `getInvitationByToken` and
  // `claimMember` never send mail and must not require RESEND_API_KEY/RESEND_FROM to read.
  get mailer() {
    return invitationMailer()
  },
})
const contactRequestWrites = (): ContactRequestWriteDeps => ({
  directory: discoverableMemberDirectory(),
  contactRequests: contactRequestReader(),
  trees: trees(),
  unitOfWork: unitOfWork(),
  ids: ids(),
  clock: clock(),
})
const crossTreeWrites = (): CrossTreeWriteDeps => ({
  trees: trees(),
  families: families(),
  pool: treeMemberPool(),
  suggestions: crossTreeSuggestionReader(),
  connectionRequests: connectionRequestReader(),
  connectionRequestWriter: connectionRequestWriter(),
  links: crossTreeLinkReader(),
  unitOfWork: unitOfWork(),
  ids: ids(),
  clock: clock(),
})
const photoProcessor = lazy(() => new SharpPhotoProcessor())
const hasher = lazy(() => new BcryptjsPasswordHasher())
const clock = lazy(() => new SystemClock())

/**
 * reason: anchored on globalThis, like the Prisma client. Server Actions and the Auth.js route
 * handler can be bundled into separate module graphs; module-level counters would then exist
 * twice, and attempts made through one entry point would not count against the other.
 */
function rateLimiters(): RateLimiters {
  globalForRateLimiters.ifumbRateLimiters ??= buildRateLimiters()
  return globalForRateLimiters.ifumbRateLimiters
}

function buildRateLimiters(): RateLimiters {
  const redis = configuredUpstashRedis()
  const entries = Object.entries(RATE_LIMIT_POLICIES).map(([name, policy]) => [
    name,
    redis
      ? new UpstashRateLimiter(policy, redis)
      : new InMemoryRateLimiter({ ...policy, clock: clock() }),
  ])
  return Object.fromEntries(entries) as RateLimiters
}

/**
 * Null when Upstash is not configured — the default everywhere except a multi-instance deployment
 * (Phase 4 cutover to Vercel; see ADR 0009): dev, CI, tests and `next build` never need this secret.
 */
function configuredUpstashRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  return url && token ? new Redis({ url, token }) : null
}
const resendDelivery = lazy(
  () =>
    new ResendDelivery({
      apiKey: requireServerEnv('RESEND_API_KEY'),
      from: requireServerEnv('RESEND_FROM'),
      appUrl: requireServerEnv('APP_URL'),
      logger: appLogger,
    }),
)
const passwordResetMailer = lazy(() => new ResendPasswordResetMailer(resendDelivery()))
const pendingChangeAlertMailer = lazy(() => new ResendPendingChangeAlertMailer(resendDelivery()))
const invitationMailer = lazy(() => new ResendInvitationMailer(resendDelivery()))

// reason: every dependency is resolved lazily (`container.x()` rather than `container.x`), so that
// importing this module during `next build` never requires database or mail secrets.
export const container = {
  /** Charges one attempt to each budget; false as soon as any of them is exhausted. */
  allowsAttempt: (keys: readonly AttemptKey[]) => isAttemptAllowed(rateLimiters(), keys),
  registerUser: lazy(
    () =>
      new RegisterUserUseCase({
        users: users(),
        hasher: hasher(),
        ids: ids(),
        clock: clock(),
      }),
  ),
  authenticateUser: lazy(() => new AuthenticateUserUseCase({ users: users(), hasher: hasher() })),
  changePassword: lazy(() => new ChangePasswordUseCase({ users: users(), hasher: hasher() })),
  updateDeathDirective: lazy(() => new UpdateDeathDirectiveUseCase({ users: users() })),
  getDeathDirective: lazy(() => new GetDeathDirectiveUseCase({ users: users() })),
  requestPasswordReset: lazy(
    () =>
      new RequestPasswordResetUseCase({
        users: users(),
        tokens: new CryptoTokenGenerator(),
        mailer: passwordResetMailer(),
        clock: clock(),
      }),
  ),
  resetPassword: lazy(
    () => new ResetPasswordUseCase({ users: users(), hasher: hasher(), clock: clock() }),
  ),
  listUserTrees: lazy(() => new ListUserTreesUseCase({ trees: trees() })),
  getTreeOverview: lazy(() => new GetTreeOverviewUseCase({ trees: trees() })),
  listTreeMembers: lazy(() => new ListTreeMembersUseCase({ trees: trees(), families: families() })),
  getMemberProfile: lazy(
    () => new GetMemberProfileUseCase({ trees: trees(), families: families() }),
  ),
  getFamilyGraph: lazy(
    () =>
      new GetFamilyGraphUseCase({
        trees: trees(),
        families: families(),
        pendingChanges: pendingChanges(),
      }),
  ),
  findKinship: lazy(() => new FindKinshipUseCase({ trees: trees(), families: families() })),
  createTree: lazy(
    () => new CreateTreeUseCase({ unitOfWork: unitOfWork(), ids: ids(), clock: clock() }),
  ),
  updateTree: lazy(
    () =>
      new UpdateTreeUseCase({
        trees: trees(),
        unitOfWork: unitOfWork(),
        ids: ids(),
        clock: clock(),
      }),
  ),
  getTreeSettings: lazy(() => new GetTreeSettingsUseCase({ trees: trees() })),
  getTreeDeletionImpact: lazy(
    () =>
      new GetTreeDeletionImpactUseCase({
        trees: trees(),
        families: families(),
        invitations: invitationReader(),
        crossTreeLinks: crossTreeLinkReader(),
      }),
  ),
  deleteTree: lazy(
    () =>
      new DeleteTreeUseCase({
        trees: trees(),
        families: families(),
        unitOfWork: unitOfWork(),
        storage: configuredPhotoStorage(),
      }),
  ),
  createMember: lazy(() => new CreateMemberUseCase(treeContentWrites())),
  updateMember: lazy(() => new UpdateMemberUseCase(treeContentWrites())),
  deleteMember: lazy(() => new DeleteMemberUseCase(treeContentWrites())),
  getMemberForm: lazy(() => new GetMemberFormUseCase({ trees: trees(), families: families() })),
  // reason: `treeContentWrites()` already carries everything this needs (and more, unused,
  // structurally harmless) — passed straight through, like `approvePendingChange` below.
  toggleMemberDiscoverable: lazy(() => new ToggleMemberDiscoverableUseCase(treeContentWrites())),
  setMemberVisibilityMask: lazy(() => new SetMemberVisibilityMaskUseCase(treeContentWrites())),
  ...unionUseCases(treeContentWrites),
  // reason: Object.assign, not a spread — treeContentWrites()'s `mailer` is a getter (see there),
  // and `{ ...treeContentWrites(), photos: photoProcessor() }` would read it eagerly while copying
  // it into the new object literal, defeating its laziness for the photo use cases, which never
  // read it at all.
  ...photoUseCases(() => Object.assign(treeContentWrites(), { photos: photoProcessor() })),
  getAuditLog: lazy(
    () =>
      new GetAuditLogUseCase({
        trees: trees(),
        auditLog: new PrismaAuditLogReader(getPrismaClient()),
      }),
  ),
  exploreTrees: lazy(() => new ExplorePublicTreesUseCase({ catalog: publicTreeCatalog() })),
  getPublicTreeSummary: lazy(
    () => new GetPublicTreeSummaryUseCase({ catalog: publicTreeCatalog() }),
  ),
  listIndexablePublicTrees: lazy(
    () => new ListIndexablePublicTreesUseCase({ catalog: publicTreeCatalog() }),
  ),
  searchMembers: lazy(
    () =>
      new SearchPublicMembersUseCase({
        directory: new PrismaPublicMemberDirectory(getPrismaClient()),
      }),
  ),
  findCommonAncestors: lazy(
    () => new FindCommonAncestorsUseCase({ trees: trees(), families: families() }),
  ),
  getPendingChanges: lazy(
    () => new GetPendingChangesUseCase({ trees: trees(), pendingChanges: pendingChanges() }),
  ),
  // reason: `treeContentWrites()` already carries everything these three need (and more, unused,
  // structurally harmless) — passed straight through, never spread, so its `mailer` getter stays
  // lazy and these three, which never send mail, never construct one.
  approvePendingChange: lazy(() => new ApprovePendingChangeUseCase(treeContentWrites())),
  rejectPendingChange: lazy(() => new RejectPendingChangeUseCase(treeContentWrites())),
  reviewAllPendingChanges: lazy(() => new ReviewAllPendingChangesUseCase(treeContentWrites())),
  getNotifications: lazy(
    () => new GetNotificationsUseCase({ notifications: notificationReader() }),
  ),
  getUnreadNotificationCount: lazy(
    () => new GetUnreadNotificationCountUseCase({ notifications: notificationReader() }),
  ),
  markNotificationRead: lazy(
    () => new MarkNotificationReadUseCase({ notifications: notificationWriter() }),
  ),
  markAllNotificationsRead: lazy(
    () => new MarkAllNotificationsReadUseCase({ notifications: notificationWriter() }),
  ),
  ...invitationUseCases(invitationWrites),
  ...contactRequestUseCases(contactRequestWrites),
  ...crossTreeUseCases(crossTreeWrites),
}
