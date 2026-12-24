import React from 'react';

import {MenuItem, TextField} from '@mui/material';

import {FONT_FAMILIES, getFontFamilyLabel} from '@/documents/blocks/helpers/fontFamily';
import {useShadowRoot} from '@/ShadowRootContext';

// Built at render: the generic stacks' labels are translated, and translations load after this module
const renderOptions = () => FONT_FAMILIES.map((option) => (
    <MenuItem key={option.key} value={option.key} sx={{fontFamily: option.value}}>
        {getFontFamilyLabel(option)}
    </MenuItem>
));

type Props = {
    label: string;
    onChange: (value: string) => void;
    defaultValue: string;
};

export function FontFamily({label, onChange, defaultValue}: Props) {
    const containerElement = useShadowRoot();
    return (
        <TextField
            select
            variant="standard"
            label={label}
            value={defaultValue}
            onChange={(ev) => onChange(ev.target.value)}
            SelectProps={{MenuProps: {container: () => containerElement}}}
        >
            {renderOptions()}
        </TextField>
    );
}

type NullableProps = {
    label: string;
    onChange: (value: null | string) => void;
    defaultValue: null | string;
};

export function NullableFontFamily({label, onChange, defaultValue}: NullableProps) {
    const containerElement = useShadowRoot();
    return (
        <TextField
            select
            variant="standard"
            label={label}
            value={defaultValue ?? 'inherit'}
            onChange={(ev) => onChange(ev.target.value === 'inherit' ? null : ev.target.value)}
            SelectProps={{MenuProps: {container: () => containerElement}}}
        >
            <MenuItem value="inherit">{t('ACYM_MATCH_MAIL_SETTINGS')}</MenuItem>
            {renderOptions()}
        </TextField>
    );
}
