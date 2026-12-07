export interface Identity {
  id: string;
  name: string;
  email: string;
  imageUrl?: string;
}

export interface IdentityState {
  isLoaded: boolean;
  identity: Identity | null;
  signOut: () => void;
}
