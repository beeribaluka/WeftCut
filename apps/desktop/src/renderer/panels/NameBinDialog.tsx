// Asks for the name of a new bin.

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AppDialog } from "../components/AppDialog";
import { AppInput } from "../components/AppInput";
import { Button } from "../components/ui/button";

export function NameBinDialog({ onClose, onName }: { onClose: () => void; onName: (name: string) => void }) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const done = () => {
    if (!name.trim()) return;
    onName(name.trim());
    onClose();
  };
  return (
    <AppDialog title={t("media_pool.bin_new")} onClose={onClose} panelClassName="settings-panel">
      <div className="settings-body">
        <div className="settings-card">
          <AppInput autoFocus value={name} placeholder={t("media_pool.bin_name")} ariaLabel={t("media_pool.bin_name")} onValueChange={setName}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); done(); } }} />
          <div className="export-actions">
            <Button size="lg" onClick={onClose}>{t("media_pool.remove_cancel")}</Button>
            <Button variant="default" size="lg" disabled={!name.trim()} onClick={done}>{t("media_pool.bin_create")}</Button>
          </div>
        </div>
      </div>
    </AppDialog>
  );
}
