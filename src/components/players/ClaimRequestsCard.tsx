import { ActionError, PlayerClaimRequestWithDetails } from '@/types/database';
import { Button } from '@/components/ui/button';
import { Check, X, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface ClaimRequestsCardProps {
  requests: PlayerClaimRequestWithDetails[];
  loading: boolean;
  onApprove: (requestId: string, playerId: string, userId: string) => Promise<{ error: ActionError }>;
  onReject: (requestId: string) => Promise<{ error: ActionError }>;
}

export function ClaimRequestsCard({
  requests,
  loading,
  onApprove,
  onReject,
}: ClaimRequestsCardProps) {
  const [processingId, setProcessingId] = useState<string | null>(null);

  const handleApprove = async (request: PlayerClaimRequestWithDetails) => {
    setProcessingId(request.id);
    await onApprove(request.id, request.player_id, request.user_id);
    setProcessingId(null);
  };

  const handleReject = async (requestId: string) => {
    setProcessingId(requestId);
    await onReject(requestId);
    setProcessingId(null);
  };

  if (loading) {
    return (
      <p className="flex items-center gap-2 pt-5 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Checking for player claims…
      </p>
    );
  }

  if (requests.length === 0) {
    return null;
  }

  return (
    <section className="row-in pt-5" aria-labelledby="claims-title">
      <h2 id="claims-title" className="section-header">
        {requests.length === 1 ? '1 player claim to review' : `${requests.length} player claims to review`}
      </h2>
          {requests.map((request) => (
            <div
              key={request.id}
              className="flex items-center justify-between py-3 gap-4"
            >
              <div className="min-w-0 flex-1">
                <p className="text-base font-semibold truncate">
                  {request.profile.display_name || request.profile.username}
                  <span className="text-muted-foreground text-sm font-normal ml-1">
                    #{request.profile.discriminator}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  wants to claim <span className="font-medium text-foreground">{request.player.name}</span>
                </p>
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  size="icon"
                  variant="destructive"
                  aria-label={`Reject ${request.profile.username}`}
                  onClick={() => handleReject(request.id)}
                  disabled={processingId === request.id}
                >
                  {processingId === request.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X />
                  )}
                </Button>
                <Button
                  onClick={() => handleApprove(request)}
                  disabled={processingId === request.id}
                >
                  {processingId === request.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Check />
                      Approve
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
    </section>
  );
}
