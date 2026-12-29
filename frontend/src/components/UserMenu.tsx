"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import { DropdownMenu as Menu } from "radix-ui";
import {
  Heart,
  History,
  ListVideo,
  Settings,
  Users,
  ChartColumn,
  LogIn,
  LogOut,
  Shield,
  ChevronRight,
  UserPlus,
  ChevronDown,
  Compass,
  Home,
  Tv,
  Sparkles,
  Box,
  LayoutGrid,
  Globe,
  Bell,
} from "lucide-react";
import { useAuthStore, useProfileStore } from "@/stores";
import { Art } from "./common";
function Exit({ closeDrawer }: { closeDrawer?: () => void }) {
  const { signOut } = useClerk();
  if (closeDrawer)
    return (
      <button
        className="um-item um-exit"
        onClick={() => {
          closeDrawer();
          void signOut({ redirectUrl: "/home" });
        }}
      >
        <LogOut />
        Đăng xuất
      </button>
    );
  return (
    <Menu.Item
      className="um-item um-exit"
      onSelect={() => void signOut({ redirectUrl: "/home" })}
    >
      <LogOut />
      Đăng xuất
    </Menu.Item>
  );
}
export default function UserMenu({
  closeDrawer,
}: {
  closeDrawer?: () => void;
}) {
  const current = usePathname();
  const { signedIn, role } = useAuthStore(),
    profile = useProfileStore((s) => s.profiles[s.index]);
  const avatar = (
    <span className="avatar">
      <Art src={"/images/" + profile.avatar + ".webp"} />
    </span>
  );
  const shortcuts = [
    ["favorites", "Yêu thích", Heart],
    ["history", "Lịch sử", History],
    ["playlists", "Playlist", ListVideo],
  ] as const;
  const links = [
    ["profiles", "Đổi hồ sơ", Users],
    ["profile/statistics", "Thống kê", ChartColumn],
    ["settings", "Cài đặt", Settings],
  ] as const;
  const explore = [
    ["trending", "Thịnh hành"],
    ["ai-assistant", "Trợ lý AI"],
    ["mood", "Tâm trạng"],
    ["watch-party", "Xem chung"],
    ["universe", "Vũ trụ phim"],
  ];
  if (closeDrawer) {
    const browse = [
      ["home", "Trang chủ", Home],
      ["series", "Phim bộ", Tv],
      ["anime", "Anime", Sparkles],
      ["hoathinh3d", "Hoạt hình 3D", Box],
      ["genres", "Thể loại", LayoutGrid],
      ["countries", "Quốc gia", Globe],
    ] as const;
    const account = [...links, ["notifications", "Thông báo", Bell] as const];
    const route = (path: string) => ({
      href: "/" + path,
      onClick: closeDrawer,
      "aria-current": current === "/" + path ? ("page" as const) : undefined,
    });
    return (
      <div className="um-mobile">
        <Link className="um-head" {...route("profile")}>
          {avatar}
          <span>
            <b>{profile.name}</b>
            <small>
              {signedIn ? "Xem hồ sơ" : "Đang xem với tư cách khách"}
            </small>
          </span>
          <ChevronRight size={17} />
        </Link>
        <div className="um-grid">
          {shortcuts.map(([path, label, Icon]) => (
            <Link key={path} {...route(path)}>
              <Icon />
              {label}
            </Link>
          ))}
        </div>
        <div className="um-mobile-links">
          {browse.map(([path, label, Icon]) => (
            <Link className="um-item" key={path} {...route(path)}>
              <Icon />
              {label}
            </Link>
          ))}
        </div>
        <details>
          <summary className="um-item">
            <Compass />
            Khám phá thêm
            <ChevronDown className="ml-auto" />
          </summary>
          <div className="um-mobile-links">
            {explore.map(([path, label]) => (
              <Link className="um-item" key={path} {...route(path)}>
                {label}
              </Link>
            ))}
          </div>
        </details>
        <div className="um-mobile-links um-account">
          {account.map(([path, label, Icon]) => (
            <Link className="um-item" key={path} {...route(path)}>
              <Icon />
              {label}
            </Link>
          ))}
        </div>
        {role !== "user" && (
          <Link
            className="um-item"
            {...route(role === "admin" ? "admin" : "admin/comments")}
          >
            <Shield />
            {role === "admin" ? "Quản trị" : "Kiểm duyệt"}
          </Link>
        )}
        {signedIn ? (
          <Exit closeDrawer={closeDrawer} />
        ) : (
          <div className="um-actions">
            <Link {...route("login")}>
              <LogIn />
              Đăng nhập
            </Link>
            <Link {...route("register")}>
              <UserPlus />
              Đăng ký
            </Link>
          </div>
        )}
      </div>
    );
  }
  return (
    <Menu.Root>
      <Menu.Trigger aria-label="Menu tài khoản" className="um-trigger">
        {avatar}
        <ChevronDown size={14} />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={9}
          collisionPadding={12}
          className="um-panel"
        >
          <Menu.Item asChild>
            <Link className="um-head" href="/profile">
              {avatar}
              <span>
                <b>{profile.name}</b>
                <small>
                  {signedIn ? "Xem hồ sơ" : "Đang xem với tư cách khách"}
                </small>
              </span>
              <ChevronRight size={16} />
            </Link>
          </Menu.Item>
          <div className="um-grid">
            {shortcuts.map(([path, label, Icon]) => (
              <Menu.Item asChild key={path}>
                <Link href={"/" + path}>
                  <Icon />
                  {label}
                </Link>
              </Menu.Item>
            ))}
          </div>
          {links.map(([path, label, Icon]) => (
            <Menu.Item asChild key={path}>
              <Link className="um-item" href={"/" + path}>
                <Icon />
                {label}
              </Link>
            </Menu.Item>
          ))}
          <Menu.Sub>
            <Menu.SubTrigger className="um-item">
              <Compass />
              Khám phá
              <ChevronRight className="ml-auto" />
            </Menu.SubTrigger>
            <Menu.Portal>
              <Menu.SubContent
                className="um-panel um-sub"
                sideOffset={6}
                collisionPadding={12}
              >
                {explore.map(([path, label]) => (
                  <Menu.Item key={path} asChild>
                    <Link className="um-item" href={"/" + path}>
                      {label}
                    </Link>
                  </Menu.Item>
                ))}
              </Menu.SubContent>
            </Menu.Portal>
          </Menu.Sub>
          {role !== "user" && (
            <Menu.Item asChild>
              <Link
                className="um-item"
                href={role === "admin" ? "/admin" : "/admin/comments"}
              >
                <Shield />
                {role === "admin" ? "Quản trị" : "Kiểm duyệt"}
              </Link>
            </Menu.Item>
          )}
          <Menu.Separator className="um-rule" />
          {signedIn ? (
            <Exit />
          ) : (
            <div className="um-actions">
              <Menu.Item asChild>
                <Link href="/login">
                  <LogIn />
                  Đăng nhập
                </Link>
              </Menu.Item>
              <Menu.Item asChild>
                <Link href="/register">
                  <UserPlus />
                  Đăng ký
                </Link>
              </Menu.Item>
            </div>
          )}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
