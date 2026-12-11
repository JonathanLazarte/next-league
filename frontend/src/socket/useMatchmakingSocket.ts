import { useEffect } from 'react'
import type { Socket } from 'socket.io-client'
import { useAppDispatch, useAppSelector } from '@/hooks/hooks'
import {
  leaveParty,
  removePartyMember,
  setParty,
  setPartyMembers,
  setQueueStatus,
} from '@/redux/slices/matchmakingSlice'
import type { PartyMember } from '@/redux/slices/matchmakingSlice'

export function useMatchmakingSocket(socket: Socket | null) {
  const dispatch = useAppDispatch()
  const userId = useAppSelector((state) => state.user.id)

  useEffect(() => {
    if (!socket) return

    const onParty = (payload: { queue: string; partyOwner: PartyMember; partyId: string }) => {
      dispatch(setParty(payload))
    }
    const onLeft = ({ player }: { player?: PartyMember }) => {
      if (!player?.userId || player.userId === userId) {
        dispatch(leaveParty())
        return
      }
      dispatch(removePartyMember(player.userId))
    }
    const onJoined = ({ player }: { player: PartyMember }) => {
      dispatch(setPartyMembers(player))
    }
    const onClosed = () => {
      dispatch(leaveParty())
    }
    const onQueue = (payload: { status: "idle" | "searching"; startedAt: number; estimatedTime: number }) => {
      dispatch(setQueueStatus(payload))
    }
    const onError = ({ error, scope, queue }: { error?: string; scope?: string; queue?: string }) => {
      if (scope !== "queue" || error !== "missing" || !queue) return
      socket.emit("party:create", { queue })
    }

    socket.on('party:set', onParty)
    socket.on('party:player-left', onLeft)
    socket.on('party:player-joined', onJoined)
    socket.on('party:closed', onClosed)
    socket.on('queue:updated', onQueue)
    socket.on('party:error', onError)

    return () => {
      socket.off('party:set', onParty)
      socket.off('party:player-left', onLeft)
      socket.off('party:player-joined', onJoined)
      socket.off('party:closed', onClosed)
      socket.off('queue:updated', onQueue)
      socket.off('party:error', onError)
    }
  }, [socket, dispatch, userId])
}
