import { SiDiscord, SiGithub } from 'react-icons/si';

/** The external links, at the bottom right of the screen in every layout. */
export function Footer() {
  return (
    <footer className="app-footer">
      <a href="https://discord.gg/xhjra9W6Bh" target="_blank" rel="noopener noreferrer" title="Join our Discord">
        <SiDiscord aria-hidden="true" />
        <span>join discord</span>
      </a>
      <a
        href="https://github.com/jacokyle01/chessrepeat"
        target="_blank"
        rel="noopener noreferrer"
        title="View on GitHub"
      >
        <SiGithub aria-hidden="true" />
        <span>view github</span>
      </a>
    </footer>
  );
}
