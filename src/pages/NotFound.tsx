import { useLocation } from "react-router-dom";
import { useEffect } from "react";
import Icon3D from "@/components/fx/Icon3D";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen items-center justify-center field-peacock on-deep px-4">
      <div className="text-center">
        <Icon3D name="face" className="bob mx-auto mb-2 h-48 w-48" />
        <h1 className="font-display text-5xl font-extrabold">404</h1>
        <p className="mb-6 mt-1 text-xl text-muted-foreground">Ye page toh genie ko bhi nahi mila.</p>
        <a href="/" className="key key-gold inline-flex h-12 items-center rounded-2xl px-6 font-display text-lg font-bold">
          Home par wapas chalo
        </a>
      </div>
    </div>
  );
};

export default NotFound;
