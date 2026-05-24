/**
 * Stories layout — public, no auth guard.
 * Any visitor can read published stories.
 * The StorySubmitForm component handles auth-gating for submissions internally.
 */
export default function StoriesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
