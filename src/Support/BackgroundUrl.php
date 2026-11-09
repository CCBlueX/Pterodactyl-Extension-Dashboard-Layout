<?php

declare(strict_types=1);

namespace DashboardLayout\Support;

use Closure;

/**
 * Keeps background images on public https hosts, so a page cannot be used to probe the user's network.
 */
final class BackgroundUrl
{
    public const int MAX_LENGTH = 2048;

    /**
     * The reason the URL may not be used, or null when it is fine.
     *
     * @param  Closure(string): list<string>|null  $lookup  the addresses of a host name
     */
    public static function problem(string $url, ?Closure $lookup = null): ?string
    {
        if (mb_strlen($url, '8bit') > self::MAX_LENGTH) {
            return 'Use a URL of at most '.self::MAX_LENGTH.' characters.';
        }

        $parts = parse_url($url);

        if ($parts === false || mb_strtolower($parts['scheme'] ?? '') !== 'https' || mb_trim($parts['host'] ?? '', '[]') === '') {
            return 'Use an https URL.';
        }

        if (isset($parts['user']) || isset($parts['pass'])) {
            return 'Leave the user name and password out of the URL.';
        }

        $host = mb_strtolower(mb_trim($parts['host'], '[]'));
        $addresses = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : ($lookup ?? self::lookup(...))($host);

        if ($addresses === []) {
            return "{$host} could not be found.";
        }

        foreach ($addresses as $address) {
            if (! self::isPublic($address)) {
                return "{$host} points to a private address.";
            }
        }

        return null;
    }

    public static function isPublic(string $address): bool
    {
        return filter_var($address, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) !== false;
    }

    /** @return list<string> */
    private static function lookup(string $host): array
    {
        $records = @dns_get_record($host, DNS_A | DNS_AAAA) ?: [];

        return array_values(array_filter(array_map(static fn (array $record): ?string => $record['ip'] ?? $record['ipv6'] ?? null, $records)));
    }
}
