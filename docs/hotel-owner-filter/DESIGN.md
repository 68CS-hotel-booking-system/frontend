---
name: StayHub Hotel Owner Filter
description: Scoped extension of the incumbent green management interface.
colors:
  management-primary: "#0b5f53"
  management-title: "#1e463d"
  surface: "#ffffff"
  divider: "#e2e8f0"
typography:
  label:
    fontFamily: "'Be Vietnam Pro', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    fontSize: "14px"
    fontWeight: 600
rounded:
  panel: "16px"
spacing:
  panel: "16px"
  label-gap: "8px"
---

# Design System: Hotel Owner Filter

## Overview

This document records only the owner filter in `src/pages/management/HotelManagementListPage.tsx`. It extends the existing Operate management shell: green actions, white panels, restrained borders and inherited Ant Design controls. It establishes no new brand or global screen rules.

## Colors

Management primary remains the action accent. Management title is the readable dark green used by the owner label and the owner-filtered empty-state title. Surface and divider retain the surrounding toolbar's white, bordered treatment.

**The Scoped Ink Rule.** Apply the filtered-empty title correction only while an owner is selected; do not change the shared empty-state component or other screens.

## Typography

Controls inherit the management provider's Be Vietnam Pro stack. The owner field has a semibold body-size label; owner options show full name and email together. There is no feature-specific display type ramp.

## Layout

The owner panel sits above the existing list toolbar inside the page's centered, maximum-width container. Its field uses the full available width and caps at 32rem from the existing 640px breakpoint. Panel padding and label spacing use the frontmatter values. Existing card/table layouts remain authoritative.

## Elevation & Depth

The owner panel is flat, separated by a border. Select popup, focus, hover and clear affordances retain the existing Ant Design provider behavior; this feature adds no elevation or motion vocabulary.

## Shapes

The panel shares the surrounding rounded surface language. The Select inherits the management provider's control shape rather than introducing a separate custom input.

## Components

### Owner filter

Visible only to admins, with the persistent label “Chủ sở hữu khách sạn” and accessible name “Lọc theo chủ sở hữu”. “Tất cả chủ sở hữu” represents no selection. Search matches the displayed name/email label locally after loading all `HOTEL_OWNER` pages from `/admin/users`, in batches of 100. Loading and lookup failure disable the Select; failure shows an alert and an explicit retry action. An active selection can also be reset after lookup failure.

**The Server Result Rule.** Selection passes `ownerId` through the hotel query key and `/management/hotels` request alongside page and size. Hotel rows and totals come from that server response; owner filtering does not trim the current page locally.

Changing or clearing the owner resets the page to zero. “Đặt lại” clears owner, keyword and status state. Hotel pagination remains 12 items per page. Non-admin requests omit the owner selection.

### Filtered empty state

An empty response with an owner selected says “Chủ sở hữu này chưa có khách sạn”, explains how to change or clear the filter, and provides “Xóa bộ lọc” alongside the existing add-hotel action. Its title uses management title ink from the frontmatter. Hotel loading and error/retry behavior remain the existing list states.

## Do's and Don'ts

- **Do** preserve the management theme and the existing searchable Select behavior.
- **Do** keep complete owner lookup, explicit retry, server totals and page reset coupled to this interaction.
- **Don't** claim keyword or status filtering is enabled: those incumbent controls remain disabled in API mode.
- **Don't** promote the existing header kicker, API implementation hint or unrelated shell/table limitations into reusable design rules.

Source authority: the page above; `src/features/hotels/{model/hotel.ts,api/hotel-management-api.ts,hooks/use-hotel-list-query.ts}`; `src/features/users/{api/users-api.ts,hooks/use-hotel-owner-lookup.ts}`; and `src/app/layouts/AdminLayout.tsx`.

Review authority: `.impeccable/review/owner-filter-finish-review.md` records **ship for the scored contrast fix only**. Final evidence is `owner-filter-confirm-{filtered,empty}-{1440,390}.png` in that review directory. Documentation adds no new exploratory QA or whole-screen approval.
