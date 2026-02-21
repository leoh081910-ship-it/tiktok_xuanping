import { Layout } from "./components/layout/Layout";
import Index from "./pages/Index";
import DataCollection from "./pages/DataCollection";
import Products from "./pages/Products";
import MarketInsights from "./pages/MarketInsights";
import TikTokOfficial from "./pages/TikTokOfficial";
import Recommendations from "./pages/Recommendations";
import Favorites from "./pages/Favorites";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import VerifyConfig from "./pages/VerifyConfig";
import EnvDebug from "./pages/EnvDebug";
import TitleOptimizerDemoPage from "./pages/TitleOptimizerDemoPage";
import { V31DataCollection } from "./pages/V31DataCollection";
import { V31Recommendations } from "./pages/V31Recommendations";
import V4Home from "./pages/v4.0/V4Home";
import V4FileUpload from "./pages/v4.0/V4FileUpload";
import V4DataProcessing from "./pages/v4.0/V4DataProcessing";
import V4Dashboard from "./pages/v4.0/V4Dashboard";
import V4DashboardEnhanced from "./pages/v4.0/V4DashboardEnhanced";

export const routers = [
    {
      path: "/login",
      name: 'login',
      element: <Login />,
    },
    {
      path: "/",
      name: 'home',
      element: <Layout><Index /></Layout>,
    },
    {
      path: "/data-collection",
      name: 'data-collection',
      element: <Layout><DataCollection /></Layout>,
    },
    {
      path: "/products",
      name: 'products',
      element: <Layout><Products /></Layout>,
    },
    {
      path: "/market-insights",
      name: 'market-insights',
      element: <Layout><MarketInsights /></Layout>,
    },
    {
      path: "/tiktok-official",
      name: 'tiktok-official',
      element: <Layout><TikTokOfficial /></Layout>,
    },
    {
      path: "/recommendations",
      name: 'recommendations',
      element: <Layout><Recommendations /></Layout>,
    },
    {
      path: "/favorites",
      name: 'favorites',
      element: <Layout><Favorites /></Layout>,
    },
    {
      path: "/settings",
      name: 'settings',
      element: <Layout><Settings /></Layout>,
    },
    {
      path: "/verify-config",
      name: 'verify-config',
      element: <Layout><VerifyConfig /></Layout>,
    },
    {
      path: "/env-debug",
      name: 'env-debug',
      element: <Layout><EnvDebug /></Layout>,
    },
    {
      path: "/title-optimizer-demo",
      name: 'title-optimizer-demo',
      element: <Layout><TitleOptimizerDemoPage /></Layout>,
    },
    {
      path: "/v3.1/collection",
      name: 'v3.1-collection',
      element: <Layout><V31DataCollection /></Layout>,
    },
    {
      path: "/v3.1/recommendations",
      name: 'v3.1-recommendations',
      element: <Layout><V31Recommendations /></Layout>,
    },
    {
      path: "/v4.0",
      name: 'v4.0-home',
      element: <V4Home />,
    },
    {
      path: "/v4.0/upload",
      name: 'v4.0-upload',
      element: <V4FileUpload />,
    },
    {
      path: "/v4.0/processing",
      name: 'v4.0-processing',
      element: <V4DataProcessing />,
    },
    {
      path: "/v4.0/dashboard",
      name: 'v4.0-dashboard',
      element: <V4Dashboard />,
    },
    {
      path: "/v4.0/smart",
      name: 'v4.0-smart',
      element: <V4DashboardEnhanced />,
    },
    /* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */
    {
      path: "*",
      name: '404',
      element: <NotFound />,
    },
];

declare global {
  interface Window {
    __routers__: typeof routers;
  }
}

window.__routers__ = routers;