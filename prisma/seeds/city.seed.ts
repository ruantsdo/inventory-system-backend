import type { PrismaClient } from "../../src/generated/prisma/client";

interface IbgeUF {
  id: number;
  sigla: string;
  nome: string;
}

interface IbgeMesorregiao {
  id: number;
  nome: string;
  UF: IbgeUF;
}

interface IbgeMicrorregiao {
  id: number;
  nome: string;
  mesorregiao: IbgeMesorregiao;
}

interface IbgeRegiaoIntermediaria {
  id: number;
  nome: string;
  UF: IbgeUF;
}

interface IbgeRegiaoImediata {
  id: number;
  nome: string;
  "regiao-intermediaria"?: IbgeRegiaoIntermediaria;
}

interface IbgeMunicipio {
  id: number;
  nome: string;
  microrregiao?: IbgeMicrorregiao | null;
  "regiao-imediata"?: IbgeRegiaoImediata | null;
}

type IbgeMunicipiosResponse = IbgeMunicipio[];

export async function seedCity(prisma: PrismaClient) {
  console.log("Iniciando seed de cidades...");

  const count = await prisma.city.count();

  if (count === 0) {
    console.log("Baixando lista de municípios do IBGE...");
    const response = await fetch("https://servicodados.ibge.gov.br/api/v1/localidades/municipios");

    if (!response.ok) {
      throw new Error(`Falha ao obter dados do IBGE: ${response.statusText}`);
    }

    const rawCities: IbgeMunicipiosResponse = await response.json();

    const formattedCities = rawCities
      .map((city) => {
        const uf =
          city.microrregiao?.mesorregiao?.UF ||
          city["regiao-imediata"]?.["regiao-intermediaria"]?.UF;

        if (!uf?.nome || !uf?.sigla) {
          return null;
        }

        return {
          name: city.nome,
          state: `${uf.nome} - ${uf.sigla}`,
          country: "BR",
        };
      })
      .filter((city): city is { name: string; state: string; country: string } => city !== null);

    console.log(`Inserindo ${formattedCities.length} cidades no banco...`);
    await prisma.city.createMany({
      data: formattedCities,
      skipDuplicates: true,
    });
  }

  const targetCity = await prisma.city.findFirst({
    where: {
      name: "Alagoinhas",
      state: "Bahia - BA",
      country: "BR",
    },
  });

  if (!targetCity) {
    throw new Error("Erro crítico: Cidade de Alagoinhas não encontrada após o seed.");
  }

  console.log("Cidades populadas. Registro de Alagoinhas pronto para uso.");
  return targetCity;
}
