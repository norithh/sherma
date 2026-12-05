import { type FC, Suspense, lazy } from "react";
import type { RouteChildrenProps, RouteProps } from "react-router-dom";
import { Route, Switch } from "react-router-dom";

import { useFiles } from "../../hooks/files/useFileResolver";
import type { SelectedItem } from "../../types/data/items";
import { useBulkEnabled } from "../Bulk/BulkSelectionState";
import { ItemView } from "../Item/Containers/ItemView";

const BulkView = lazy(() =>
    import(/* webpackChunkName: "BulkView" */ "../Bulk/BulkView").then((m) => ({
        default: m.BulkView,
    })),
);
const ItemEdit = lazy(() =>
    import(/* webpackChunkName: "ItemEdit" */ "../Item/Containers/ItemEdit").then((m) => ({
        default: m.ItemEdit,
    })),
);
const ItemHistory = lazy(() =>
    import(/* webpackChunkName: "ItemHistory" */ "../Item/Containers/ItemHistory").then((m) => ({
        default: m.ItemHistory,
    })),
);
const ItemNew = lazy(() =>
    import(/* webpackChunkName: "ItemNew" */ "../Item/Containers/ItemNew").then((m) => ({
        default: m.ItemNew,
    })),
);

type Props = RouteChildrenProps & {
    fallback?: RouteProps["component"];
    prefix?: string;
};

export const ItemSwitch: FC<Props> = ({ match, fallback }) => {
    const sub = (path: string) => `${match?.path}/${path}`;
    const bulkEnabled = useBulkEnabled();

    useFiles();

    if (bulkEnabled)
        return (
            <Suspense fallback={null}>
                <BulkView />
            </Suspense>
        );

    return match ? (
        <Suspense fallback={null}>
            <Switch>
                <Route exact path={sub("item/new/:type")} component={ItemNew} />
                <Route exact path={sub(":shareId/item/:itemId")}>
                    {({ match }) => <ItemView {...(match!.params as SelectedItem)} />}
                </Route>
                <Route exact path={sub(":shareId/item/:itemId/edit")} component={ItemEdit} />
                <Route path={sub(":shareId/item/:itemId/history")} component={ItemHistory} />
                <Route component={fallback} />
            </Switch>
        </Suspense>
    ) : null;
};
