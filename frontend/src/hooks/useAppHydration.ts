import { useEffect } from 'react';
import { useUser } from "@/hooks/useUser";
import { useUserChampions } from "@/hooks/useUserChampions";
import { useUserSkins } from "@/hooks/useUserSkins";
import { useUserIcons } from "@/hooks/useUserIcons";
import { preload } from 'react-dom'
import { useAppSelector } from '@/hooks/hooks'

export const useAppHydration = ( token: string | null ) => {
  const { fetchUser } = useUser();
  const { getUserChampions } = useUserChampions();
  const { getUserSkins } = useUserSkins()
  const { getUserIcons } = useUserIcons()
  const offline = useAppSelector((state) => state.auth.offline)

  useEffect(() => {
    if (!token || offline) return;
    preload('/collection/borders/borders_epic.png', { as: "image" })
    getUserChampions(token);
    getUserSkins(token);
    getUserIcons(token);
    fetchUser(token);
  }, [token, offline, fetchUser, getUserChampions, getUserSkins, getUserIcons]);
};
