import { createRoot } from 'react-dom/client';

import { ExtensionRoot } from '../../lib/components/Extension/ExtensionRoot';
import { ExtensionSetup } from '../../lib/components/Extension/ExtensionSetup';
import { Popup } from './Popup';
import { setupTooltips } from './shermaTooltip';

const container = document.querySelector('.app-root');
setupTooltips();

const root = createRoot(container!);

root.render(
    <ExtensionRoot endpoint="popup" wasm>
        <ExtensionSetup>
            <Popup />
        </ExtensionSetup>
    </ExtensionRoot>
);
