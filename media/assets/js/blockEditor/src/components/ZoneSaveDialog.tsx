import React, { useState } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  TextField,
} from '@mui/material';

import { useShadowRoot } from '../ShadowRootContext';

type Props = {
  open: boolean;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
};

export default function ZoneSaveDialog({ open, onClose, onSave }: Props) {
  const containerElement = useShadowRoot();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reset = () => {
    setName('');
    setError(null);
  };

  const handleClose = () => {
    if (saving) return;
    reset();
    onClose();
  };

  const handleSubmit = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t('ACYM_REQUIRED'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(trimmed);
      reset();
      onClose();
    } catch (e) {
      setError((e as Error)?.message || t('ACYM_ERROR_SAVING'));
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <Dialog
      open
      onClose={handleClose}
      container={() => containerElement}
      maxWidth="xs"
      fullWidth
    >
      <DialogTitle>{t('ACYM_NEW_CUSTOM_ZONE')}</DialogTitle>
      <DialogContent>
        <DialogContentText>{t('ACYM_ZONE_SAVE_TEXT')}</DialogContentText>
        <TextField
          autoFocus
          fullWidth
          label={t('ACYM_ZONE_NAME')}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
          error={!!error}
          helperText={error}
          margin="dense"
          disabled={saving}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={saving}>{t('ACYM_CANCEL')}</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={saving}>
          {saving ? t('ACYM_SAVING_EMAIL') : t('ACYM_SAVE')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
