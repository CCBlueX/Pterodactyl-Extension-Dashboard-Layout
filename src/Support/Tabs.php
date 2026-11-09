<?php

declare(strict_types=1);

namespace DashboardLayout\Support;

final class Tabs
{
    /** The navigation key of the console, which cannot be hidden. */
    public const string CONSOLE = ':index';

    public const int MAX = 100;

    /**
     * The order and hidden set to store: unique keys, at most MAX each, the console never hidden.
     *
     * @param  list<string>  $order
     * @param  list<string>  $hidden
     * @return array{order: list<string>, hidden: list<string>}
     */
    public static function clean(array $order, array $hidden): array
    {
        $unique = static fn (array $keys): array => array_slice(array_values(array_unique($keys)), 0, self::MAX);

        return [
            'order' => $unique($order),
            'hidden' => $unique(array_values(array_filter($hidden, static fn (string $key): bool => $key !== self::CONSOLE))),
        ];
    }
}
