import type { ReactNode } from "react";

export function AdminPageTitle({
  title,
  description,
}: {
  title: string;
  description?: ReactNode;
}) {
  const space = title.indexOf(" ");
  return (
    <div className="admin-page-heading">
      <h1 className="admin-page-title">
        {space < 0 ? (
          <span>{title}</span>
        ) : (
          <>
            {title.slice(0, space)} <span>{title.slice(space + 1)}</span>
          </>
        )}
      </h1>
      {description && <p className="admin-page-description">{description}</p>}
    </div>
  );
}
