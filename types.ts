export interface ResourceClass {
  SLOTS_MAGIA?: Record<string, string>;
  PONTOS_KI_Furia_Inspiracao?: string;
  HABILIDADES_CHAVE?: string | Record<string, string>;
  [key: string]: any;
}

export interface CombatStats {
  DC_HABILIDADE_MAIOR: string;
  BONUS_ATAQUE_MAIOR: string;
  MODIFICADORES_ATRIBUTO: string | Record<string, string>;
}

export interface PCStatus {
  NOME: string;
  CLASSE: string;
  HP: string | number;
  CA: string | number;
  PROFICIENCIAS: string;
  RECURSOS_CLASSE: ResourceClass;
  ESTATISTICAS_COMBATE: CombatStats;
  CONDICOES: string | string[];
}

export interface Encounter {
  INIMIGOS: string;
  INICIATIVA_ORDEM?: string | string[];
}

export interface GameState {
  SISTEMA: string;
  VERSAO: string;
  CONTEXTO_ATUAL: string;
  CAOS_RATING: number;
  PC_STATUS: PCStatus;
  ENCONTRO_ATUAL: Encounter;
  LORE_RESTRITO: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string; // The narrative text only
  rawState?: GameState; // The state snapshot at this point (only for model)
  timestamp: number;
}
