import { IS_POKEBATTLER_SITE, ORIGINAL_SITE } from "../../lib/site";

/** Only on pokechespin.pokebattler.com: whose site this is, and what the fork is for. */
export default function TrialNote() {
  if (!IS_POKEBATTLER_SITE) return null;
  return (
    <p className="textslate text-xs text-center px-4 py-2 max-w-2xl mx-auto">
      This is a trial fork of <a className="link" href={ORIGINAL_SITE}>PokéChespin</a> by CreatorBeastGD. It shows the
      results of Pokebattler's simulator beside the original ones. The site and the ideas are the author's:{" "}
      <a className="link" href="https://github.com/CreatorBeastGD/pokechespin">GitHub</a>,{" "}
      <a className="link" href="https://buymeacoffee.com/creatorbeastgd">support the author</a>.
    </p>
  );
}
