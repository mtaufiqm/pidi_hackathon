import { Box, Card, Center, Container, Stack, Text } from "@chakra-ui/react";
import type { JSX } from "react";

export function NotFoundPage(): JSX.Element {
    return (
        <Container>
            <Center>
                <Stack align={"center"}>
                    <Box height={"40vh"}/>
                    <Card.Root variant={"elevated"} bg={"navy"} color={"yellow.solid"}>
                        <Card.Body>
                            <Text>Not Found</Text>
                            <Text fontWeight={"bold"}>Halaman Tidak Ditemukan</Text>
                        </Card.Body>
                    </Card.Root>
                </Stack>
            </Center>
        </Container>
    );
}