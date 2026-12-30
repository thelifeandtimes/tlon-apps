import type { PropsWithChildren } from 'react';

import { ScopedAttachmentProvider } from '../../ui/contexts/attachment';

// Sibling threads share a route, but each reply has its own composer.
// Keep uploads in the current ship's draft store while that composer is away.
export function ThreadAttachments({
  channelId,
  postId,
  children,
}: PropsWithChildren<{ channelId: string; postId: string }>) {
  const id = `thread:${channelId}:${postId}`;
  return (
    <ScopedAttachmentProvider key={id} id={id}>
      {children}
    </ScopedAttachmentProvider>
  );
}
