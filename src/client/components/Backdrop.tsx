import { cn } from '@pterodactyl/sdk';
import type { Dim } from '../api';

// The page's own background colour over the image, so text on it stays readable.
export const DIMS: Record<Dim, { label: string; overlay: string }> = {
    light: { label: 'Light', overlay: 'dl:bg-background/70' },
    medium: { label: 'Medium', overlay: 'dl:bg-background/82' },
    strong: { label: 'Strong', overlay: 'dl:bg-background/92' },
};

/** A CSS url() for an https image; quotes, backslashes and whitespace are escaped. */
export const imageUrl = (url: string): string | undefined => (url.startsWith('https://') ? `url("${url.replace(/["\\\s]/g, encodeURIComponent)}")` : undefined);

/** An image behind the page, dimmed with the page background. `fixed` pins it to the viewport. */
export default function Backdrop({ url, dim, fixed = false, className }: { url: string; dim: Dim; fixed?: boolean; className?: string }) {
    const image = imageUrl(url);

    if (!image) {
        return null;
    }

    return (
        <div aria-hidden className={cn('dl:pointer-events-none dl:inset-0 dl:bg-cover dl:bg-center', fixed ? 'dl:fixed dl:-z-10' : 'dl:absolute', className)} style={{ backgroundImage: image }}>
            <div className={cn('dl:absolute dl:inset-0', DIMS[dim].overlay)} />
        </div>
    );
}
