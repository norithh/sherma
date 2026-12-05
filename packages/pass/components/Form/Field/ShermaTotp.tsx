import { type ChangeEvent, type FC, useState } from 'react';

import { IcLock } from '@proton/icons/icons/IcLock';

import { joinShermaNote, parseShermaTotp, toShermaLine } from '../../../lib/sherma/totp';
import { type BaseTextFieldProps, TextField } from './TextField';
import { TextAreaField, type TextAreaFieldProps } from './TextareaField';

export const ShermaBubble: FC<{ onRemove?: () => void; onEdit?: () => void }> = ({ onRemove, onEdit }) => (
    <span className="sherma-bubble">
        Sherma
        {onEdit && (
            <button type="button" className="sherma-bubble-x" onClick={onEdit} aria-label="Edit">
                ✎
            </button>
        )}
        {onRemove && (
            <button type="button" className="sherma-bubble-x" onClick={onRemove} aria-label="Remove">
                ×
            </button>
        )}
    </span>
);

/** Note field: the Sherma 2FA first line is shown as a bubble, the rest stays editable. */
export const ShermaNoteField: FC<TextAreaFieldProps & { rawByDefault?: boolean }> = ({ rawByDefault, ...props }) => {
    const { field, form } = props;
    const [raw, setRaw] = useState(Boolean(rawByDefault));
    const parsed = parseShermaTotp(field.value);
    if (!parsed) return <TextAreaField {...props} />;

    /** Raw mode shows the whole note, so the sh:// line can be edited in place */
    if (raw) {
        return (
            <>
                <ShermaBubble onEdit={() => setRaw(false)} />
                <TextAreaField {...props} />
            </>
        );
    }

    const set = (value: string) => void form.setFieldValue(field.name, value);
    return (
        <>
            <ShermaBubble onEdit={() => setRaw(true)} onRemove={() => set(parsed.rest)} />
            <TextAreaField
                {...props}
                field={{
                    ...field,
                    value: parsed.rest,
                    onChange: (e: ChangeEvent<HTMLTextAreaElement>) => {
                        set(joinShermaNote(parsed.line, e.target.value));
                    },
                }}
            />
        </>
    );
};

/** 2FA secret input that writes the first line of the note. */
export const ShermaSecretField: FC<BaseTextFieldProps> = (props) => {
    const { field, form } = props;
    const parsed = parseShermaTotp(field.value);

    return (
        <TextField
            {...props}
            icon={IcLock}
            field={{
                ...field,
                value: parsed?.secret ?? '',
                onChange: (e: ChangeEvent<HTMLInputElement>) => {
                    void form.setFieldValue(
                        field.name,
                        joinShermaNote(toShermaLine(e.target.value), parsed ? parsed.rest : field.value)
                    );
                },
            }}
        />
    );
};
