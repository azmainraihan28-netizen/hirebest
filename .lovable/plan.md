## Plan

**Remove hero video from `src/routes/index.tsx`:**
- Remove `<HeroVideoCard />` usage in the hero section (line ~186).
- Delete the `HeroVideoCard` component definition and its supporting state/refs/probe logic.
- Remove now-unused imports (`useRef`, `useEffect` if unused elsewhere) and the `VIDEO_SRC` constant.
- Adjust hero layout (grid → single column / centered) so the remaining copy + CTAs fill the space cleanly without a visual gap.

**Sync with Supabase:**
- No schema or data change is required for this UI edit. I'll run `supabase--cloud_status` to confirm the backend is `ACTIVE_HEALTHY` and verify there are no pending migrations or drift before finishing. Nothing else to migrate.

**Out of scope:** copy changes, other sections, auth/data logic.