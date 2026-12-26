import { useTranslation } from "react-i18next";
import { AppSelect } from "../components/AppSelect";
import { COLOR_PALETTES, COLOR_THEME_IDS, isColorTheme, type ColorTheme } from "../../shared/color-themes";
import { setAppSettings, useColorTheme } from "./appSettingsStore";

/** The swatch beside each name: the panel color with the theme's accent. */
function Swatch({ theme }: { theme: ColorTheme }) {
  const palette = theme === "dark" ? { panel: "#111419", accent: "#2563eb" } : COLOR_PALETTES[theme];
  return (
    <span
      aria-hidden
      className="color-theme-swatch"
      style={{ background: `linear-gradient(135deg, ${palette.panel} 50%, ${palette.accent} 50%)` }}
    />
  );
}

export function ColorThemeControl({ onError }: { onError: (message: string) => void }) {
  const { t } = useTranslation();
  const theme = useColorTheme();
  return (
    <>
      <div className="settings-control-row">
        <span className="settings-toggle-label">{t("settings.color_theme")}</span>
        <AppSelect
          className="settings-select"
          ariaLabel={t("settings.color_theme")}
          value={theme}
          options={COLOR_THEME_IDS.map((value) => ({
            value,
            label: t(`settings.color_themes.${value}`),
            detail: <Swatch theme={value} />,
          }))}
          onValueChange={(value) => {
            if (isColorTheme(value)) void setAppSettings({ color_theme: value }).catch((err) => onError(String(err)));
          }}
        />
      </div>
      <p className="settings-toggle-hint">{t("settings.color_theme_hint")}</p>
    </>
  );
}
