/**
 * The `linkCard` node, which the editor makes from a pasted URL.
 *
 * A link to a SmartEmailing form becomes the form itself; see
 * `smartEmailing.ts` for why authors place it this way. Every other card is
 * drawn as the SDK draws it. The SDK does not export its own handler, so a
 * handler for this node has to draw ordinary cards too: this copies the SDK's
 * markup and classes (sdk-next 2.2) so those cards look exactly as before.
 */
import type { NodeProps } from "@venuecms/sdk-next";

import { SmartEmailingForm } from "./SmartEmailingForm";
import { smartEmailingFormAction } from "./smartEmailing";

const text = (value: unknown) =>
  typeof value === "string" && value ? value : null;

const LinkCard = ({ node }: NodeProps) => {
  const attrs = node.attrs ?? {};
  const href = text(attrs.href) ?? undefined;
  const title = text(attrs.title);
  const description = text(attrs.description);
  const site = text(attrs.site);
  const image = text(attrs.image);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="my-4 block overflow-hidden bg-card no-underline transition-opacity hover:opacity-80"
    >
      {image ? (
        <img
          src={image}
          alt={title ?? ""}
          className="aspect-video w-full object-cover"
        />
      ) : null}
      <div className="p-4">
        {title ? (
          <h3 className="mb-2 text-base font-semibold text-primary">{title}</h3>
        ) : null}
        {site ? <span className="text-xs text-secondary">{site}</span> : null}
        {description ? (
          <p className="mt-2 text-sm text-secondary">{description}</p>
        ) : null}
      </div>
    </a>
  );
};

const linkCardFor =
  (inverted: boolean) =>
  ({ node }: NodeProps) => {
    const action = smartEmailingFormAction(node.attrs?.href);
    return action ? (
      <SmartEmailingForm action={action} inverted={inverted} />
    ) : (
      <LinkCard node={node} />
    );
  };

export const LinkCardBlock = linkCardFor(false);

/** The same block on an inverted surface: the footer. */
export const InvertedLinkCardBlock = linkCardFor(true);
