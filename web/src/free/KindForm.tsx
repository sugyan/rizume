import type { ComponentProps } from "react";
import {
  Choice,
  DifficultyChoice,
  GenerateForm,
  PresetChoice,
  SizeChoice,
} from "../../players/shared/GenerateForm";
import { usePlayerText, useText } from "../i18n/language";
import { type Kind, type Settle } from "./kind";

/**
 * Free play's form: the players' own, with a button for a stored puzzle before
 * the one that makes a new one.
 */
export default function KindForm({
  settled: { kind, offer },
  onChange,
  onPlay,
  ...form
}: {
  /** What is picked, and what there is to pick. */
  settled: ReturnType<Settle>;
  onChange: (kind: Kind) => void;
  /** Asks for a stored puzzle. */
  onPlay: () => void;
} & Pick<
  ComponentProps<typeof GenerateForm>,
  "generator" | "problem" | "onGenerate" | "onShowHowToPlay"
>) {
  const t = useText();
  // The form's texts are the same in every player. Guchopa's has the styles too.
  const { messages: player } = usePlayerText("guchopa");
  const messages = {
    ...player,
    form: { ...player.form, title: t.free.form, generate: t.free.make },
  };
  const { styleName } = player.app;
  const change = (changed: Partial<Kind>) => onChange({ ...kind, ...changed });
  // The recommended puzzles of a genre with styles have mixed clues.
  const presetStyle = kind.style && "mixed";
  return (
    <GenerateForm
      messages={messages}
      ready={{ label: t.free.play, note: t.free.buttons, onPlay }}
      {...form}
    >
      <PresetChoice
        messages={messages}
        names={t.difficulties}
        presets={offer.presets}
        value={offer.presets.find(
          ({ size, difficulty }) =>
            size === kind.n &&
            difficulty === kind.difficulty &&
            kind.style === presetStyle,
        )}
        onChange={({ size, difficulty }) =>
          change({ n: size, difficulty, style: presetStyle })
        }
        picked={[
          [
            messages.form.sizeName(kind.n),
            ...(kind.style ? [styleName[kind.style]] : []),
          ],
          kind.difficulty && t.difficulties[kind.difficulty],
        ]}
      >
        <SizeChoice
          messages={messages}
          sizes={offer.sizes}
          value={kind.n}
          onChange={(n) => change({ n })}
        />
        {kind.style && (
          <Choice
            legend={player.app.style}
            options={offer.styles.map((style) => ({
              value: style,
              label: styleName[style],
            }))}
            value={kind.style}
            onChange={(style) => change({ style })}
          />
        )}
        <DifficultyChoice
          messages={messages}
          names={t.difficulties}
          difficulties={offer.difficulties}
          value={kind.difficulty}
          onChange={(difficulty) => change({ difficulty })}
        />
      </PresetChoice>
    </GenerateForm>
  );
}
