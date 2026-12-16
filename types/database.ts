export type PetSpecies = 'mochi' | 'kumo' | 'pipo' | 'michi';

export type PetActionType = 'feed' | 'play' | 'sleep' | 'pet';

export interface Database {
  public: {
    Tables: {
      pets: {
        Row: {
          id: string;
          name: string;
          species: PetSpecies;
          invite_code: string;
          hunger: number;
          happiness: number;
          energy: number;
          last_updated_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          species?: PetSpecies;
          invite_code: string;
          hunger?: number;
          happiness?: number;
          energy?: number;
          last_updated_at?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          species?: PetSpecies;
          invite_code?: string;
          hunger?: number;
          happiness?: number;
          energy?: number;
          last_updated_at?: string;
        };
        Relationships: [];
      };
      pet_members: {
        Row: {
          id: string;
          pet_id: string;
          user_id: string;
          display_name: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          user_id: string;
          display_name?: string;
          joined_at?: string;
        };
        Update: {
          display_name?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pet_members_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          }
        ];
      };
      pet_actions: {
        Row: {
          id: string;
          pet_id: string;
          actor_id: string;
          actor_name: string;
          action_type: PetActionType;
          created_at: string;
        };
        Insert: {
          id?: string;
          pet_id: string;
          actor_id: string;
          actor_name?: string;
          action_type: PetActionType;
          created_at?: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'pet_actions_pet_id_fkey';
            columns: ['pet_id'];
            isOneToOne: false;
            referencedRelation: 'pets';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_pet_room: {
        Args: {
          p_name: string;
          p_species: string;
          p_invite_code: string;
          p_display_name: string;
        };
        Returns: Array<{
          pet_id: string;
          invite_code: string;
        }>;
      };
      join_pet_by_code: {
        Args: {
          p_code: string;
          p_display_name: string;
        };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
