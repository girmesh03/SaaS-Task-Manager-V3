import { Navigate } from "react-router";
import { RoutePlaceholder } from "../../components/common";
import { useAuth } from "../../hooks";
import { USER_ROLES } from "../../utils/constants";

/**
 * Settings page placeholder.
 *
 * @returns {JSX.Element} Page placeholder element.
 * @throws {never} This component does not throw.
 */
const Component = () => {
  const { user } = useAuth();

  if (user?.role !== USER_ROLES.SUPER_ADMIN) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <RoutePlaceholder
      title="Settings"
      description="Organization-level settings placeholder (SuperAdmin only)."
      routePath="/dashboard/settings"
    />
  );
};

export default Component;
