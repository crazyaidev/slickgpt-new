/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  // Without these two, `next dev` writes a file with instructions for AI assistants (AGENTS.md) into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default nextConfig