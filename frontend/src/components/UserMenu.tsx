"use client";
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
} from "lucide-react";
import { useAuthStore, useProfileStore } from "@/stores";
import { Art } from "./common";
function Exit() {
  const { signOut } = useClerk();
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
export default function UserMenu() {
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
                {[
                  ["trending", "Thịnh hành"],
                  ["ai-assistant", "Trợ lý AI"],
                  ["mood", "Tâm trạng"],
                  ["watch-party", "Xem chung"],
                  ["universe", "Vũ trụ phim"],
                ].map(([path, label]) => (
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
