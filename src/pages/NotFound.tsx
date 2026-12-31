import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <AuthScreen eyebrow="Error 404" headline="This seat is empty.">
      <p className="text-muted-foreground">The page you were looking for doesn't exist or has moved.</p>
      <Button asChild size="lg" className="mt-6 w-full">
        <Link to="/">Back to the table</Link>
      </Button>
    </AuthScreen>
  );
};

export default NotFound;
