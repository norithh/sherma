import { createRoot } from 'react-dom/client';

import { ExtensionRoot } from '../../../lib/components/Extension/ExtensionRoot';
import { ExtensionSetup } from '../../../lib/components/Extension/ExtensionSetup';
import { Settings } from './Settings';
import { setupTooltips } from '../../popup/shermaTooltip';

const container = document.getElementById('root');
setupTooltips();

const root = createRoot(container!);

root.render(
    <ExtensionRoot endpoint="page" wasm>
        <ExtensionSetup>
            <Settings />
        </ExtensionSetup>
    </ExtensionRoot>
);
