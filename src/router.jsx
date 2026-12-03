import { createBrowserRouter, useParams } from "react-router";
import AppLayout from "./App.jsx";
import RouteError from "./components/RouteError.jsx";
import AppLoading from "./components/AppLoading.jsx";
import Home from "./pages/Home.jsx";
import Search from "./pages/Search.jsx";
import ProviderDetails from "./pages/ProviderDetails.jsx";
import Bookings from "./pages/Bookings.jsx";
import Profile from "./pages/Profile.jsx";
import Services from "./pages/Services.jsx";
import Instructors from "./pages/Instructors.jsx";
import NotFound from "./pages/NotFound.jsx";
import Saved from "./pages/Saved.jsx";
import Login from "./pages/Login.jsx";
import ProviderDashboard from "./pages/ProviderDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import { BookingProvider } from "./context/BookingContext.jsx";
import {
  bookingsLoader, homeLoader, instructorsLoader,
  providerDetailsLoader, savedLoader, searchLoader,
  servicesLoader, shouldRevalidateBookings, shouldRevalidateDirectory, shouldRevalidateSearch,
} from "./routes/loaders.js";

function BookingsRoute() {
  return <BookingProvider><Bookings /></BookingProvider>;
}

function ProviderDashboardRoute() {
  return <BookingProvider><ProviderDashboard /></BookingProvider>;
}

function ProviderDetailsRoute() {
  const { id } = useParams();
  return <ProviderDetails key={id} />;
}

export const router = createBrowserRouter([{
  Component: AppLayout,
  errorElement: <RouteError />,
  children: [
    { index: true, Component: Home, loader: homeLoader, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "login", Component: Login, loader: searchLoader, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "search", Component: Search, loader: searchLoader, shouldRevalidate: shouldRevalidateSearch, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "services", Component: Services, loader: servicesLoader, shouldRevalidate: shouldRevalidateDirectory, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "instructors", Component: Instructors, loader: instructorsLoader, shouldRevalidate: shouldRevalidateDirectory, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "providers/:id", Component: ProviderDetailsRoute, loader: providerDetailsLoader, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "bookings", Component: BookingsRoute, loader: bookingsLoader, shouldRevalidate: shouldRevalidateBookings, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "provider-dashboard", Component: ProviderDashboardRoute },
    { path: "admin", Component: AdminDashboard },
    { path: "profile", Component: Profile },
    { path: "saved", Component: Saved, loader: savedLoader, shouldRevalidate: shouldRevalidateDirectory, HydrateFallback: AppLoading, errorElement: <RouteError /> },
    { path: "*", Component: NotFound },
  ],
}]);