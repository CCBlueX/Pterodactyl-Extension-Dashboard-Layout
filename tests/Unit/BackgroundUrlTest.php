<?php

declare(strict_types=1);

namespace DashboardLayout\Tests\Unit;

use Closure;
use DashboardLayout\Support\BackgroundUrl;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class BackgroundUrlTest extends TestCase
{
    /** @return array<string, array{string, string}> */
    public static function refused(): array
    {
        return [
            'http' => ['http://images.example.com/a.png', 'Use an https URL.'],
            'no scheme' => ['images.example.com/a.png', 'Use an https URL.'],
            'data url' => ['data:image/png;base64,AAAA', 'Use an https URL.'],
            'javascript' => ['javascript:alert(1)', 'Use an https URL.'],
            'credentials' => ['https://user:secret@images.example.com/a.png', 'Leave the user name and password out of the URL.'],
            'user only' => ['https://user@images.example.com/a.png', 'Leave the user name and password out of the URL.'],
            'loopback' => ['https://127.0.0.1/a.png', '127.0.0.1 points to a private address.'],
            'private' => ['https://192.168.1.10/a.png', '192.168.1.10 points to a private address.'],
            'ipv6 loopback' => ['https://[::1]/a.png', '::1 points to a private address.'],
            'private name' => ['https://nas.home.example/a.png', 'nas.home.example points to a private address.'],
            'unknown name' => ['https://missing.example/a.png', 'missing.example could not be found.'],
            'too long' => ['https://images.example.com/'.str_repeat('a', 2048), 'Use a URL of at most 2048 characters.'],
        ];
    }

    public function test_a_public_https_image_is_fine(): void
    {
        $this->assertNull(BackgroundUrl::problem('https://images.example.com/wallpapers/forest.jpg?w=1920', $this->dns()));
        $this->assertNull(BackgroundUrl::problem('https://1.1.1.1/a.png', $this->dns()));
    }

    #[DataProvider('refused')]
    public function test_other_urls_are_refused(string $url, string $problem): void
    {
        $this->assertSame($problem, BackgroundUrl::problem($url, $this->dns()));
    }

    /** @return Closure(string): list<string> */
    private function dns(): Closure
    {
        $records = ['images.example.com' => ['93.184.215.14', '2606:2800:21f:cb07:6820:80da:af6b:8b2c'], 'nas.home.example' => ['93.184.215.14', '10.0.0.5']];

        return static fn (string $host): array => $records[$host] ?? [];
    }
}
