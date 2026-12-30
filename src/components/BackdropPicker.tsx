import { useRef, useState, type CSSProperties } from 'react';
import { Check, ImagePlus, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { BackgroundKind, BackgroundSettings, ScenePalette, ThemeMode } from '@/types';
import {
  SCENE_PRESETS,
  buildImageScene,
  buildSceneMesh,
  buildSceneSwatch,
  defaultBackground,
  isDefaultBackground,
  prepareBackdropImage,
} from '@/lib/backdrop';
import { Button, Card, CardHead } from '@/components/ui';

const TABS: { id: BackgroundKind; label: string }[] = [
  { id: 'preset', label: 'Scenes' },
  { id: 'custom', label: 'Colors' },
  { id: 'image', label: 'Photo' },
];

interface BackdropPickerProps {
  background: BackgroundSettings;
  mode: ThemeMode;
  onChange: (recipe: (background: BackgroundSettings) => void) => void;
}

export function BackdropPicker({ background, mode, onChange }: BackdropPickerProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const palette = mode === 'dark' ? background.customDark : background.customLight;

  const uploadPhoto = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const image = await prepareBackdropImage(file);
      onChange((bg) => {
        bg.image = image;
        bg.kind = 'image';
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not use that image.');
    } finally {
      setBusy(false);
    }
  };

  const setPaletteColor = (field: keyof ScenePalette, value: string) => {
    onChange((bg) => {
      bg.kind = 'custom';
      const target = mode === 'dark' ? bg.customDark : bg.customLight;
      target[field] = value;
    });
  };

  const tabHint =
    background.kind === 'preset'
      ? 'Six moods, each tuned separately for dark and light.'
      : background.kind === 'custom'
        ? `Editing the ${mode} backdrop. Dark and light keep separate colors so text stays readable.`
        : 'A photo sits behind the glass under a theme-aware fade.';

  return (
    <Card>
      <CardHead
        title="Backdrop"
        sub="The scene beneath all the floating glass. Pick a mood, mix colors, or use your own photo."
        right={
          <Button
            variant="ghost"
            className="btn-sm"
            icon={<RotateCcw size={14} aria-hidden />}
            disabled={isDefaultBackground(background)}
            onClick={() => onChange((bg) => { Object.assign(bg, defaultBackground()); })}
          >
            Reset
          </Button>
        }
      />

      <div className="backdrop-toolbar">
        <div className="segmented backdrop-tabs" role="group" aria-label="Backdrop source">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={background.kind === tab.id ? 'active' : ''}
              aria-pressed={background.kind === tab.id}
              onClick={() => onChange((bg) => { bg.kind = tab.id; })}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="tiny muted backdrop-hint">{tabHint}</span>
      </div>

      {background.kind === 'preset' ? (
        <div className="scene-grid" role="group" aria-label="Backdrop scene">
          {SCENE_PRESETS.map((preset) => {
            const active = background.scene === preset.id;
            const preview = buildSceneSwatch(mode === 'dark' ? preset.dark : preset.light, mode);
            return (
              <button
                key={preset.id}
                type="button"
                className={`scene-tile ${active ? 'active' : ''}`}
                aria-pressed={active}
                title={preset.blurb}
                onClick={() => onChange((bg) => { bg.kind = 'preset'; bg.scene = preset.id; })}
              >
                <span className="scene-swatch" style={{ background: preview }} aria-hidden>
                  {active ? (
                    <span className="scene-check">
                      <Check size={13} strokeWidth={3} aria-hidden />
                    </span>
                  ) : null}
                </span>
                <span className="scene-name">{preset.label}</span>
                <span className="scene-blurb">{preset.blurb}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {background.kind === 'custom' ? (
        <div className="custom-scene">
          <div
            className="custom-preview"
            style={{ background: buildSceneMesh(palette, mode) }}
            role="img"
            aria-label={`Custom ${mode} backdrop preview`}
          />
          <div className="stack-sm grow">
            <div className="color-grid">
              <ColorField label="Base" value={palette.base} onChange={(value) => setPaletteColor('base', value)} />
              <ColorField label="Glow one" value={palette.glowA} onChange={(value) => setPaletteColor('glowA', value)} />
              <ColorField label="Glow two" value={palette.glowB} onChange={(value) => setPaletteColor('glowB', value)} />
            </div>
            <p className="field-hint" style={{ margin: 0 }}>
              Base sets the room tone. Glow one lights the upper-right and lower-left; glow two adds the brighter
              secondary highlights. Switch theme to tune the other one.
            </p>
          </div>
        </div>
      ) : null}

      {background.kind === 'image' ? (
        <div className="photo-scene">
          {background.image ? (
            <>
              <div
                className="photo-preview"
                style={{ background: buildImageScene(background.image, background.veil, mode) }}
                role="img"
                aria-label="Current backdrop photo preview"
              />
              <div className="stack-sm grow">
                <div className="row-wrap">
                  <Button
                    variant="ghost"
                    className="btn-sm"
                    icon={<Upload size={14} aria-hidden />}
                    disabled={busy}
                    onClick={() => fileRef.current?.click()}
                  >
                    {busy ? 'Preparing…' : 'Replace photo'}
                  </Button>
                  <Button
                    variant="ghost"
                    className="btn-sm"
                    icon={<Trash2 size={14} aria-hidden />}
                    disabled={busy}
                    onClick={() => { setError(''); onChange((bg) => { bg.image = ''; }); }}
                  >
                    Remove photo
                  </Button>
                </div>
                <label className="field">
                  <span className="field-label">
                    Fade over photo <span className="faint tabular">{background.veil}%</span>
                  </span>
                  <input
                    className="veil-slider"
                    type="range"
                    min={0}
                    max={90}
                    step={5}
                    value={background.veil}
                    style={{ '--veil-fill': `${Math.round((background.veil / 90) * 100)}%` } as CSSProperties}
                    onChange={(event) => {
                      const veil = Number(event.target.value);
                      onChange((bg) => { bg.veil = veil; });
                    }}
                  />
                  <span className="field-hint">
                    Higher calms the photo behind the glass. Dark and light themes each fade with their own tone.
                  </span>
                </label>
              </div>
            </>
          ) : (
            <div
              className="photo-empty"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                void uploadPhoto(event.dataTransfer.files?.[0]);
              }}
            >
              <span className="empty-icon" aria-hidden>
                <ImagePlus size={20} />
              </span>
              <div className="grow">
                <strong>Use a photo of your own</strong>
                <p className="field-hint">
                  JPG, PNG, WebP, GIF or AVIF. Drop one here or choose a file — it is shrunk and stored in your
                  planner on this device.
                </p>
              </div>
              <Button
                icon={<Upload size={15} aria-hidden />}
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                {busy ? 'Preparing…' : 'Choose photo'}
              </Button>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
            className="sr-only"
            aria-label="Choose backdrop photo"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              void uploadPhoto(file);
            }}
          />
        </div>
      ) : null}

      {error ? <div className="note-box error" role="alert" style={{ marginTop: 16 }}>{error}</div> : null}
    </Card>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="color-field">
      <input
        type="color"
        value={value}
        aria-label={`${label} color`}
        onChange={(event) => onChange(event.target.value)}
      />
      <span className="color-meta">
        <span className="color-label">{label}</span>
        <span className="color-hex tabular">{value.toUpperCase()}</span>
      </span>
    </label>
  );
}
