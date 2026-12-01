import { useEffect, useState } from 'react';
import type { Skin, SkinModel } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { useToast } from '../../core/toast';
import { useAction } from '../../core/useAction';
import { Alert, Field, Modal, Button, SwitchRow } from '../../ui';
import { SkinPreview } from './SkinPreview';
import { readSkinFile } from './skinRender';

interface Loaded {
  image: HTMLImageElement;
  base64: string;
  url: string;
}

const VALID_SIZES = new Set(['64x64', '64x32']);

export function UploadSkinDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (skin: Skin) => void }): React.JSX.Element {
  const { client } = useSession();
  const { notify } = useToast();
  const action = useAction();
  const [file, setFile] = useState<Loaded | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [model, setModel] = useState<SkinModel>('classic');
  const [isPublic, setPublic] = useState(false);

  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);

  const pick = (selected: File | undefined): void => {
    setFileError(null);
    if (!selected) return;
    if (selected.type !== 'image/png') {
      setFileError('El archivo debe ser un PNG.');
      return;
    }
    if (selected.size > 32 * 1024) {
      setFileError('El archivo pesa demasiado (máximo 32 KB).');
      return;
    }
    readSkinFile(selected).then(
      (loaded) => {
        if (!VALID_SIZES.has(`${loaded.image.width}x${loaded.image.height}`)) {
          setFileError('La skin debe medir 64x64 píxeles (o 64x32 en formato antiguo).');
          return;
        }
        setFile(loaded);
        setName((current) => current || selected.name.replace(/\.png$/i, '').slice(0, 40));
      },
      () => setFileError('No se pudo leer la imagen.'),
    );
  };

  const submit = (): void => {
    if (!file) return;
    void action.run(async () => {
      const skin = await client.uploadSkin({ name: name.trim(), model, visibility: isPublic ? 'public' : 'private', texture: file.base64 });
      notify(isPublic ? 'Skin subida y publicada en la comunidad.' : 'Skin subida a tu biblioteca.');
      onCreated(skin);
    });
  };

  return (
    <Modal title="Subir skin" description="Archivo PNG de 64x64 píxeles. Por defecto es privada: solo la usas tú." onClose={onClose}>
      <form className="form upload-form" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <div className="upload-grid">
          <div className="upload-preview">{file ? <SkinPreview image={file.image} model={model} scale={8} label="Vista previa de la skin" /> : <p className="muted">Sin archivo</p>}</div>
          <div className="stack-sm">
            <div className="field">
              <label htmlFor="skin-file">Archivo PNG</label>
              <input id="skin-file" type="file" accept="image/png" onChange={(event) => pick(event.target.files?.[0])} />
              {fileError ? <p className="field-error">{fileError}</p> : null}
            </div>
            <Field label="Nombre" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required />
            <fieldset className="picker">
              <legend>Modelo de brazos</legend>
              <div className="segmented">
                {(['classic', 'slim'] as const).map((value) => (
                  <label key={value} className={model === value ? 'is-selected' : undefined}>
                    <input type="radio" name="model" checked={model === value} onChange={() => setModel(value)} />
                    {value === 'classic' ? 'Clásico (4 px)' : 'Fino (3 px)'}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        </div>
        <SwitchRow label="Publicar en la comunidad" description="Cualquiera podrá verla y usarla desde el explorador. Puedes cambiarlo cuando quieras." checked={isPublic} onChange={setPublic} />
        {action.error ? <Alert tone="danger">{action.error}</Alert> : null}
        <div className="modal-actions">
          <Button onClick={onClose} disabled={action.busy}>Cancelar</Button>
          <Button type="submit" variant="primary" loading={action.busy} disabled={!file || name.trim().length === 0}>Subir skin</Button>
        </div>
      </form>
    </Modal>
  );
}
