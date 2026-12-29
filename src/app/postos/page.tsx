import type { Metadata } from 'next'
import { PostsScreen } from '@/ui/posts-screen'

export const metadata: Metadata = { title: 'Postos' }

export default function Page() {
  return <PostsScreen />
}
